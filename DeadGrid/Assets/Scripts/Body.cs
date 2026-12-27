using System; using System.Collections.Generic; using UnityEngine;
namespace DG
{
    public class Clip { public string n; public float dur, st; public int nc, fr; public string[] node; public bool[] rot; public Quaternion[][] q; public Vector3[][] p; public float Speed => st / dur; public float Stride => st / nc; }
    public class Kind { public string n; public string[] node; public int[] par; public Vector3[] p, s; public Quaternion[] q; public Mesh[] mesh; public Material[] mat; public int[][] bone; public readonly Dictionary<Clip, int[]> map = new Dictionary<Clip, int[]>(); }
    public static class People
    {
        public static readonly Dictionary<string, Kind> kinds = new Dictionary<string, Kind>(); public static readonly Dictionary<string, Clip> clips = new Dictionary<string, Clip>();
        static string Nm(string s) => s.Replace("Bip01_", "").Replace("Bip01 ", "").Replace(' ', '_');
        public static void Load()
        {
            var r = new Bin("people"); int n = r.I(); for (int i = 0; i < n; i++)
            {
                var k = new Kind { n = r.S() }; int c = r.I(); k.node = new string[c]; k.par = new int[c]; k.p = new Vector3[c]; k.q = new Quaternion[c]; k.s = new Vector3[c]; for (int j = 0; j < c; j++) { k.node[j] = Nm(r.S()); k.par[j] = r.I(); k.p[j] = new Vector3(r.F(), r.F(), r.F()); k.q[j] = new Quaternion(r.F(), r.F(), r.F(), r.F()); k.s[j] = new Vector3(r.F(), r.F(), r.F()); }
                int m = r.I(); k.mesh = new Mesh[m]; k.mat = new Material[m]; k.bone = new int[m][]; for (int j = 0; j < m; j++)
                {
                    int mi = r.I(); r.S(); k.mat[j] = Mats.Get(mi); var me = Geo.Read(r, true, out var bi, out var bw); int bn = r.I(); k.bone[j] = new int[bn]; var bp = new Matrix4x4[bn]; for (int q = 0; q < bn; q++) { k.bone[j][q] = r.I(); bp[q] = r.M(); }
                    var W = new BoneWeight[me.vertexCount]; for (int v = 0; v < W.Length; v++) W[v] = new BoneWeight { boneIndex0 = bi[v * 4], boneIndex1 = bi[v * 4 + 1], boneIndex2 = bi[v * 4 + 2], boneIndex3 = bi[v * 4 + 3], weight0 = bw[v * 4], weight1 = bw[v * 4 + 1], weight2 = bw[v * 4 + 2], weight3 = bw[v * 4 + 3] }; me.boneWeights = W; me.bindposes = bp; me.name = k.n + j; k.mesh[j] = me;
                }
                kinds[k.n] = k;
            }
            r = new Bin("moves"); n = r.I(); for (int i = 0; i < n; i++)
            {
                var c = new Clip { n = r.S(), dur = r.F(), st = r.F(), nc = Mathf.Max(1, r.I()), fr = r.I() }; int t = r.I(); c.node = new string[t]; c.rot = new bool[t]; c.q = new Quaternion[t][]; c.p = new Vector3[t][]; for (int j = 0; j < t; j++) { c.node[j] = Nm(r.S()); c.rot[j] = r.I() == 1; if (c.rot[j]) c.q[j] = r.A<Quaternion>(c.fr); else c.p[j] = r.A<Vector3>(c.fr); }
                clips[c.n] = c;
            }
        }
        public static Clip[] Clips(params string[] n) { var L = new List<Clip>(); foreach (var s in n) if (clips.TryGetValue(s, out var c)) L.Add(c); return L.ToArray(); }
    }
    // a body. The legs follow the ground that really passes under them
    public class Body
    {
        public readonly Transform root, model; public readonly Kind k; readonly Transform[] t; readonly Dictionary<string, Transform> by = new Dictionary<string, Transform>(); readonly Quaternion[] cq; readonly Vector3[] cp; readonly float[] wq, wp; public readonly List<Renderer> skins = new List<Renderer>();
        public Clip[] gait; public Clip idle; float phase, idleT, gw; Vector3 last, vel, slow; bool started; float lf, lr; public float speed;
        public Body(string name, Transform parent)
        {
            k = People.kinds[name]; root = new GameObject(name).transform; root.SetParent(parent); model = new GameObject("model").transform; model.SetParent(root, false); model.localRotation = Quaternion.Euler(0, 180, 0); int n = k.node.Length; t = new Transform[n]; cq = new Quaternion[n]; cp = new Vector3[n]; wq = new float[n]; wp = new float[n];
            for (int i = 0; i < n; i++) { var x = t[i] = new GameObject(k.node[i]).transform; x.SetParent(k.par[i] < 0 ? model : t[k.par[i]], false); x.localPosition = k.p[i]; x.localRotation = k.q[i]; x.localScale = k.s[i]; if (!by.ContainsKey(k.node[i])) by[k.node[i]] = x; }
            for (int j = 0; j < k.mesh.Length; j++) { var o = new GameObject("skin" + j); o.transform.SetParent(root, false); var s = o.AddComponent<SkinnedMeshRenderer>(); var B = new Transform[k.bone[j].Length]; for (int q = 0; q < B.Length; q++) B[q] = t[k.bone[j][q]]; s.bones = B; s.sharedMesh = k.mesh[j]; s.sharedMaterial = k.mat[j]; s.rootBone = root; s.localBounds = new Bounds(new Vector3(0, 1, 0), new Vector3(2.4f, 2.6f, 2.4f)); s.updateWhenOffscreen = false; skins.Add(s); }
            phase = UnityEngine.Random.value; idleT = UnityEngine.Random.value * 9;
        }
        public Transform B(string n) => by.TryGetValue(n, out var x) ? x : root;
        public bool Seen { get { foreach (var s in skins) if (s.isVisible) return true; return false; } }
        void Mix(Clip c, float u, float w)
        {
            if (w <= .001f || c == null) return; if (!k.map.TryGetValue(c, out var M)) { M = new int[c.node.Length]; for (int i = 0; i < M.Length; i++) M[i] = Array.IndexOf(k.node, c.node[i]); k.map[c] = M; }
            float f = Mathf.Repeat(u, 1) * (c.fr - 1); int a = Mathf.Min(c.fr - 2, (int)f); float d = f - a; for (int i = 0; i < M.Length; i++)
            {
                int b = M[i]; if (b < 0) continue; if (c.rot[i]) { var q = Quaternion.LerpUnclamped(c.q[i][a], c.q[i][a + 1], d); float s = wq[b] += w; cq[b] = s - w < 1e-5f ? q : Quaternion.Lerp(cq[b], q, w / s); } else { var p = Vector3.LerpUnclamped(c.p[i][a], c.p[i][a + 1], d); float s = wp[b] += w; cp[b] = s - w < 1e-5f ? p : Vector3.Lerp(cp[b], p, w / s); }
            }
        }
        public void Tick(float dt, Vector3 pos, float yaw, bool draw = true)
        {
            if (!started) { last = pos; started = true; } if (dt > 1e-5f) { var d = pos - last; d.y = 0; if (d.sqrMagnitude > 1.7f) { vel = slow = Vector3.zero; } else vel = Vector3.Lerp(vel, d / dt, 1 - Mathf.Exp(-16 * dt)); } last = pos; root.SetPositionAndRotation(pos, Quaternion.Euler(0, yaw, 0));
            Vector3 F = root.forward, R = root.right; float f = Vector3.Dot(vel, F), r = Vector3.Dot(vel, R), v = Mathf.Sqrt(f * f + r * r), back = f < -.25f * v && v > .1f ? -1 : 1; speed = v; idleT += dt;
            int i = 0; float kk = 0, l = 1; if (gait != null && gait.Length > 0) { while (i < gait.Length - 1 && v > gait[i + 1].Speed) i++; if (i < gait.Length - 1) kk = Mathf.Clamp01((v - gait[i].Speed) / Mathf.Max(.01f, gait[i + 1].Speed - gait[i].Speed)); l = Mathf.Lerp(gait[i].Stride, gait[Mathf.Min(i + 1, gait.Length - 1)].Stride, kk) * Mathf.Lerp(.55f, 1, Mathf.Clamp01(v / (gait[0].Speed * .85f))); float want = Mathf.SmoothStep(0, 1, Mathf.InverseLerp(.04f, .5f, v)); gw = Mathf.MoveTowards(gw, want, dt * (want > gw ? 9 : 6)); phase += (v > .03f ? v * back / Mathf.Max(.2f, l) : 0) * dt; }
            if (!draw) return; Array.Clear(wq, 0, wq.Length); Array.Clear(wp, 0, wp.Length); if (gait != null && gait.Length > 0) { Mix(gait[i], phase / gait[i].nc, gw * (1 - kk)); if (kk > 0) Mix(gait[i + 1], phase / gait[i + 1].nc, gw * kk); } if (idle != null) Mix(idle, idleT / idle.dur, 1 - gw);
            for (int b = 0; b < t.Length; b++) { if (wq[b] > 0) t[b].localRotation = cq[b]; if (wp[b] > 0) t[b].localPosition = cp[b]; }
            slow = Vector3.Lerp(slow, vel, 1 - Mathf.Exp(-6.5f * dt)); var a1 = vel - slow; lf = Mathf.Lerp(lf, Mathf.Clamp(Vector3.Dot(a1, F) * .055f, -.13f, .16f), 1 - Mathf.Exp(-10 * dt)); lr = Mathf.Lerp(lr, Mathf.Clamp(Vector3.Dot(a1, R) * .05f, -.13f, .13f), 1 - Mathf.Exp(-10 * dt)); model.localRotation = Quaternion.Euler(lf * 57.3f, 0, -lr * 57.3f) * Quaternion.Euler(0, 180, 0);
            float off = gw > .1f && v > .3f ? Mathf.Clamp(Mathf.Atan2(r * back, f * back), -1, 1) * 57.3f : 0; offA = Mathf.Lerp(offA, off, 1 - Mathf.Exp(-9 * dt)); if (Mathf.Abs(offA) > 1) { Turn(B("Pelvis"), Quaternion.AngleAxis(offA * .85f, Vector3.up)); Turn(B("Spine1"), Quaternion.AngleAxis(-offA * .85f, Vector3.up)); }
        }
        float offA;
        public static void Turn(Transform b, Quaternion q) => b.rotation = q * b.rotation;
        public static void Point(Transform b, Transform c, Vector3 d, float w = 1) { var q = Quaternion.FromToRotation(c.position - b.position, d); if (w < 1) q = Quaternion.Slerp(Quaternion.identity, q, w); b.rotation = q * b.rotation; }
        public static void Reach(Transform u, Transform f, Transform h, Vector3 to, Vector3 pole)
        {
            Vector3 A = u.position; float a = Vector3.Distance(A, f.position), b = Vector3.Distance(f.position, h.position); var D = to - A; float d = Mathf.Clamp(D.magnitude, Mathf.Abs(a - b) + .01f, (a + b) * .995f); D.Normalize(); float x = (a * a - b * b + d * d) / (2 * d), y = Mathf.Sqrt(Mathf.Max(0, a * a - x * x)); var n = (pole - D * Vector3.Dot(pole, D)).normalized; Point(u, f, D * x + n * y); Point(f, h, to - f.position);
        }
    }
    // a rifle held the way hands hold it: the numbers were measured on the weapon itself
    public class Rifle
    {
        class Grip { public Vector3 w, f, a; public float[] q; public Vector3[] t; } static Vector3 Z(float x, float y, float z) => new Vector3(x, y, -z);
        static readonly Grip RG = new Grip { w = Z(-.0556f, .0289f, -.4015f), f = Z(.294f, -.412f, .862f), a = Z(0, -.902f, -.431f), q = new float[] { -20, 35, 40, -2, 12, 52, 74, 20, 58, 82, 12, 24 }, t = new[] { new Vector3(.269f, -.958f, -.104f), new Vector3(.801f, -.547f, .242f), new Vector3(.966f, -.2f, .163f) } };
        static readonly Grip LG = new Grip { w = Z(.0515f, -.0198f, -.0677f), f = Z(-.655f, .198f, .729f), a = Z(-.75f, -.05f, -.66f), q = new float[] { 14, 32, 46, 58, 26, 56, 80, 10, 24, 88, 10, 8 }, t = new[] { new Vector3(.39f, -.907f, .159f), new Vector3(.815f, .023f, .579f), new Vector3(.876f, .331f, .351f) } };
        static readonly Vector3 Butt = Z(0, -.05f, -.612f), Muz = Z(.007f, .034f, .575f); public readonly Transform o; public float up; float arm;
        public Rifle(Transform parent) { o = new GameObject("rifle").transform; o.SetParent(parent); var r = new Bin("rifle"); int n = r.I(); for (int i = 0; i < n; i++) { int mi = r.I(); var m = Geo.Read(r, false, out _, out _); var g = new GameObject("part"); g.transform.SetParent(o, false); g.AddComponent<MeshFilter>().sharedMesh = m; g.AddComponent<MeshRenderer>().sharedMaterial = Mats.Get(mi); } }
        public Vector3 Muzzle => o.TransformPoint(Muz);
        public void Hold(Body b, float yaw, float pitch, bool aim, float kick, float dt)
        {
            up = Mathf.MoveTowards(up, aim ? 1 : 0, dt * 6); float k = Mathf.SmoothStep(0, 1, up); var turn = Quaternion.Euler(0, yaw, 0); Vector3 F = turn * Vector3.forward, L = turn * Vector3.left; Body.Turn(b.B("Spine1"), Quaternion.AngleAxis(41 * Mathf.Lerp(.35f, 1, k), Vector3.up)); Body.Turn(b.B("Neck"), Quaternion.AngleAxis(-34 * Mathf.Lerp(.35f, 1, k), Vector3.up));
            Transform ru = b.B("R_UpperArm"), lu = b.B("L_UpperArm"); if (arm == 0) arm = Vector3.Distance(lu.position, b.B("L_Forearm").position) + Vector3.Distance(b.B("L_Forearm").position, b.B("L_Hand").position); Vector3 R0 = ru.position; var dA = Quaternion.AngleAxis(pitch, turn * Vector3.right) * F; Vector3 dB = (L * .62f + Vector3.down * .32f + F * .62f).normalized;
            Quaternion qA = Quaternion.LookRotation(-dA, Vector3.up), qB = Quaternion.LookRotation(-dB, Vector3.up), q = Quaternion.Slerp(qB, qA, k); Vector3 cA = R0 + L * .025f + F * (.175f - kick * .045f) + Vector3.up * .015f, cB = R0 + L * .02f + F * .17f + Vector3.down * .15f; o.rotation = q; o.position = Vector3.Lerp(cB, cA, k) - q * Butt;
            { var W = o.TransformPoint(LG.w); float far = Vector3.Distance(W, lu.position) - arm * .985f; if (far > 0) o.position += (lu.position - W).normalized * Mathf.Min(far, .11f); }
            Put(b, "R", RG, -L * Mathf.Lerp(.9f, 1, k) + Vector3.up * Mathf.Lerp(-.42f, -.28f, k)); Put(b, "L", LG, L * .55f + Vector3.down);
        }
        void Put(Body b, string s, Grip g, Vector3 pole)
        {
            Transform h = b.B(s + "_Hand"), f2 = b.B(s + "_Finger2"); Body.Reach(b.B(s + "_UpperArm"), b.B(s + "_Forearm"), h, o.TransformPoint(g.w), pole); Vector3 f = o.rotation * g.f.normalized, a = o.rotation * g.a; a = (a - f * Vector3.Dot(a, f)).normalized;
            Vector3 F = (f2.position - h.position).normalized, C = b.B(s + "_Finger4").position - b.B(s + "_Finger1").position; C = (C - F * Vector3.Dot(C, F)).normalized; h.rotation = Quaternion.LookRotation(f, a) * Quaternion.Inverse(Quaternion.LookRotation(F, C)) * h.rotation; Vector3 N = s == "R" ? Vector3.Cross(a, f) : Vector3.Cross(f, a);
            for (int i = 1; i <= 4; i++) { string n = s + "_Finger" + i; Transform x = b.B(n), y = b.B(n + "1"), z = b.B(n + "2"); float p = g.q[i * 3 - 3], r = p + g.q[i * 3 - 2]; if (y == b.root || z == b.root) continue; Body.Point(x, y, f * Mathf.Cos(p / 57.3f) + N * Mathf.Sin(p / 57.3f)); Body.Point(y, z, f * Mathf.Cos(r / 57.3f) + N * Mathf.Sin(r / 57.3f)); z.rotation = Quaternion.AngleAxis(g.q[i * 3 - 1] * .8f, Vector3.Cross(f, N)) * z.rotation; }
            { Transform x = b.B(s + "_Finger0"), y = b.B(s + "_Finger01"), z = b.B(s + "_Finger02"); if (y != b.root) Body.Point(x, y, f * g.t[0].x + a * g.t[0].y + N * g.t[0].z); if (y != b.root && z != b.root) Body.Point(y, z, f * g.t[1].x + a * g.t[1].y + N * g.t[1].z); }
        }
    }
}
