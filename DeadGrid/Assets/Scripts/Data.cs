using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text; using UnityEngine; using UnityEngine.Rendering;
namespace DG
{
    // reads the files that were carried over from the first version of the game
    public class Bin
    {
        readonly byte[] b; int p;
        public Bin(string n) { b = Resources.Load<TextAsset>("dg/" + n).bytes; }
        public int I() { int v = BitConverter.ToInt32(b, p); p += 4; return v; }
        public float F() { float v = BitConverter.ToSingle(b, p); p += 4; return v; }
        public string S() { int n = I(); string s = Encoding.UTF8.GetString(b, p, n); p += n; return s; }
        public T[] A<T>(int n) where T : struct { var o = new T[n]; int k = n * Marshal.SizeOf(typeof(T)); MemoryMarshal.Cast<byte, T>(new ReadOnlySpan<byte>(b, p, k)).CopyTo(o); p += k; return o; }
        public Matrix4x4 M() { var a = A<float>(16); var m = new Matrix4x4(); for (int i = 0; i < 16; i++) m[i] = a[i]; return m; }
    }
    [Serializable] public class MatInfo { public string n; public float[] c; public float o, cut, ro, me; public int two, vc, t, b; }
    [Serializable] class MatList { public MatInfo[] m; }
    public static class Mats
    {
        static MatInfo[] L; static readonly Dictionary<int, Material> D = new Dictionary<int, Material>(); static readonly Dictionary<int, Texture2D> Tx = new Dictionary<int, Texture2D>(); static Shader sh;
        static Texture2D Tex(int i) { if (!Tx.TryGetValue(i, out var t)) Tx[i] = t = Resources.Load<Texture2D>("dg/tex/t" + i); return t; }
        public static MatInfo Info(int i) { if (L == null) L = JsonUtility.FromJson<MatList>(Resources.Load<TextAsset>("dg/mats").text).m; return L[i]; }
        public static Material Get(int i, float snow = 0)
        {
            int key = i * 2 + (snow > 0 ? 1 : 0); if (D.TryGetValue(key, out var m)) return m; var q = Info(i); if (sh == null) sh = Resources.Load<Shader>("dg/sh/Thing"); m = new Material(sh); D[key] = m; bool glass = q.o < .99f || q.n.ToLower().Contains("glass");
            m.SetColor("_Tint", new Color(q.c[0], q.c[1], q.c[2], 1) * (glass ? .25f : 1f)); bool cut = q.cut > 0 || q.n.EndsWith("opacity"); m.SetFloat("_Cut", cut ? Mathf.Max(q.cut, .35f) : 0); m.SetFloat("_Rough", glass ? .08f : Mathf.Clamp(q.ro, .08f, 1)); m.SetFloat("_Metal", Mathf.Clamp01(q.me) * .8f); m.SetFloat("_VC", q.vc == 1 || q.n == "gear" ? 1 : 0); m.SetFloat("_Snow", snow); m.SetFloat("_Cull", q.two == 1 || cut ? 0 : 2);
            if (q.t >= 0) m.SetTexture("_Base", Tex(q.t)); if (q.b >= 0) { m.SetTexture("_Bump", Tex(q.b)); m.SetFloat("_HasB", 1); } return m;
        }
    }
    public static class Geo
    {
        public static Mesh Read(Bin r, bool skin, out byte[] bi, out float[] bw)
        {
            int n = r.I(); var P = r.A<Vector3>(n); var N = r.A<Vector3>(n); var V = r.A<Vector2>(n); var C = r.A<Color32>(n); int k = r.I(); var I = r.A<int>(k); bi = null; bw = null; if (skin) { bi = r.A<byte>(n * 4); bw = r.A<float>(n * 4); }
            var m = new Mesh { indexFormat = n > 65000 ? IndexFormat.UInt32 : IndexFormat.UInt16 }; m.vertices = P; m.normals = N; m.uv = V; m.colors32 = C; m.triangles = I; m.RecalculateBounds(); return m;
        }
    }
    public struct Box { public float x0, x1, z0, z1, h; }
    public struct Lamp { public Vector3 p; public Color c; public float i; }
}
