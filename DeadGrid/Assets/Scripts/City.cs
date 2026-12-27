using System.Collections.Generic; using UnityEngine; using UnityEngine.Rendering;
namespace DG
{
    // the streets: blocks, what stands in them, what stops you, and where the lamps are
    public class City : MonoBehaviour
    {
        public readonly List<Box> boxes = new List<Box>(); public readonly List<Lamp> lamps = new List<Lamp>(); readonly List<Vector4> blocks = new List<Vector4>(); readonly Dictionary<int, List<int>> grid = new Dictionary<int, List<int>>(); public int tris, things;
        const float G = 8; static int Key(int x, int z) => (x + 4096) * 8192 + z + 4096;
        public Bounds area;
        public void Build()
        {
            var mat = Resources.Load<Material>("dg/City"); var r = new Bin("city"); int nc = r.I(); bool first = true;
            for (int c = 0; c < nc; c++)
            {
                float cx = r.F(), cz = r.F(), x0 = r.F(), x1 = r.F(), z0 = r.F(), z1 = r.F(); blocks.Add(new Vector4(x0, x1, z0, z1)); int n = r.I(); var P = r.A<Vector3>(n); var N = r.A<byte>(n * 4); var V = r.A<Vector2>(n); var X = r.A<byte>(n * 4); var T = r.A<byte>(n * 4); int k = r.I(); var I = r.A<int>(k); tris += k / 3;
                var m = new Mesh { name = "block" + c }; m.SetVertexBufferParams(n, new VertexAttributeDescriptor(VertexAttribute.Position, VertexAttributeFormat.Float32, 3, 0), new VertexAttributeDescriptor(VertexAttribute.Normal, VertexAttributeFormat.SNorm8, 4, 1), new VertexAttributeDescriptor(VertexAttribute.TexCoord0, VertexAttributeFormat.Float32, 2, 2), new VertexAttributeDescriptor(VertexAttribute.TexCoord1, VertexAttributeFormat.UNorm8, 4, 3), new VertexAttributeDescriptor(VertexAttribute.TexCoord2, VertexAttributeFormat.UNorm8, 4, 3));
                var Q = new byte[n * 8]; for (int i = 0; i < n; i++) for (int j = 0; j < 4; j++) { Q[i * 8 + j] = X[i * 4 + j]; Q[i * 8 + 4 + j] = T[i * 4 + j]; }
                m.SetVertexBufferData(P, 0, 0, n, 0); m.SetVertexBufferData(N, 0, 0, n * 4, 1); m.SetVertexBufferData(V, 0, 0, n, 2); m.SetVertexBufferData(Q, 0, 0, n * 8, 3); m.SetIndexBufferParams(k, IndexFormat.UInt32); m.SetIndexBufferData(I, 0, 0, k); m.subMeshCount = 1; m.SetSubMesh(0, new SubMeshDescriptor(0, k)); m.RecalculateBounds(); m.UploadMeshData(true);
                var o = new GameObject(m.name); o.transform.SetParent(transform); o.transform.position = new Vector3(cx, 0, cz); o.AddComponent<MeshFilter>().sharedMesh = m; var R = o.AddComponent<MeshRenderer>(); R.sharedMaterial = mat; R.shadowCastingMode = ShadowCastingMode.On;
                if (first) { area = R.bounds; first = false; } else area.Encapsulate(R.bounds);
                int b = r.I(); for (int i = 0; i < b; i++) Add(new Box { x0 = r.F(), x1 = r.F(), z0 = r.F(), z1 = r.F(), h = r.F() }); int l = r.I(); for (int i = 0; i < l; i++) lamps.Add(new Lamp { p = new Vector3(r.F(), r.F(), r.F()), c = new Color(r.F(), r.F(), r.F()), i = r.F() });
            }
        }
        public void Furnish()
        {
            var r = new Bin("things"); int n = r.I(); for (int i = 0; i < n; i++)
            {
                int mi = r.I(); var m = Geo.Read(r, false, out _, out _); m.UploadMeshData(true); var q = Mats.Info(mi); var mat = Mats.Get(mi, q.n.Contains("glass") || q.n.Contains("light") ? 0 : .8f); float size = m.bounds.size.magnitude; int k = r.I(); things += k;
                for (int j = 0; j < k; j++) { var M = r.M(); var o = new GameObject(q.n) { layer = size < 1.6f ? 8 : size < 4 ? 9 : 0 }; var t = o.transform; t.SetParent(transform); t.position = M.GetColumn(3); t.rotation = M.rotation; t.localScale = M.lossyScale; o.AddComponent<MeshFilter>().sharedMesh = m; var R = o.AddComponent<MeshRenderer>(); R.sharedMaterial = mat; R.shadowCastingMode = size < .7f || q.n.Contains("glass") ? ShadowCastingMode.Off : ShadowCastingMode.On; }
            }
        }
        void Add(Box b) { int id = boxes.Count; boxes.Add(b); for (int x = Mathf.FloorToInt(b.x0 / G); x <= Mathf.FloorToInt(b.x1 / G); x++) for (int z = Mathf.FloorToInt(b.z0 / G); z <= Mathf.FloorToInt(b.z1 / G); z++) { int k = Key(x, z); if (!grid.TryGetValue(k, out var L)) grid[k] = L = new List<int>(); L.Add(id); } }
        public float Ground(float x, float z) { foreach (var b in blocks) if (x > b.x && x < b.y && z > b.z && z < b.w) return .112f; return .01f; }
        // push a round body out of everything square
        public bool Push(ref Vector3 p, float r)
        {
            bool hit = false; for (int pass = 0; pass < 2; pass++) for (int x = Mathf.FloorToInt((p.x - r) / G); x <= Mathf.FloorToInt((p.x + r) / G); x++) for (int z = Mathf.FloorToInt((p.z - r) / G); z <= Mathf.FloorToInt((p.z + r) / G); z++)
            {
                if (!grid.TryGetValue(Key(x, z), out var L)) continue; foreach (int i in L)
                {
                    var b = boxes[i]; if (b.h < .25f) continue; float qx = Mathf.Clamp(p.x, b.x0, b.x1), qz = Mathf.Clamp(p.z, b.z0, b.z1), dx = p.x - qx, dz = p.z - qz, d = dx * dx + dz * dz; if (d >= r * r) continue; hit = true;
                    if (d > 1e-8f) { d = Mathf.Sqrt(d); p.x = qx + dx / d * r; p.z = qz + dz / d * r; } else { float a = p.x - b.x0, c = b.x1 - p.x, e = p.z - b.z0, f = b.z1 - p.z, m = Mathf.Min(Mathf.Min(a, c), Mathf.Min(e, f)); if (m == a) p.x = b.x0 - r; else if (m == c) p.x = b.x1 + r; else if (m == e) p.z = b.z0 - r; else p.z = b.z1 + r; }
                }
            }
            p.x = Mathf.Clamp(p.x, area.min.x + 3, area.max.x - 3); p.z = Mathf.Clamp(p.z, area.min.z + 3, area.max.z - 3); return hit;
        }
        // how far a level look goes before something at least h high stops it
        public float Look(Vector3 o, Vector3 d, float max, float h)
        {
            float best = max; int steps = Mathf.CeilToInt(max / (G * .5f)); int last = int.MinValue; for (int s = 0; s <= steps; s++)
            {
                var p = o + d * Mathf.Min(max, s * G * .5f); int k = Key(Mathf.FloorToInt(p.x / G), Mathf.FloorToInt(p.z / G)); if (k == last) continue; last = k; if (!grid.TryGetValue(k, out var L)) continue;
                foreach (int i in L) { var b = boxes[i]; if (b.h < h) continue; float t0 = 0, t1 = best; if (!Slab(o.x, d.x, b.x0, b.x1, ref t0, ref t1) || !Slab(o.z, d.z, b.z0, b.z1, ref t0, ref t1)) continue; if (t0 < best) best = t0; }
            }
            return best;
        }
        static bool Slab(float o, float d, float a, float b, ref float t0, ref float t1) { if (Mathf.Abs(d) < 1e-6f) return o > a && o < b; float x = (a - o) / d, y = (b - o) / d; if (x > y) { float q = x; x = y; y = q; } t0 = Mathf.Max(t0, x); t1 = Mathf.Min(t1, y); return t0 < t1; }
        public bool Sees(Vector3 a, Vector3 b, float h = 1.4f) { var d = b - a; d.y = 0; float l = d.magnitude; return l < .1f || Look(a, d / l, l, h) >= l - .05f; }
    }
}
