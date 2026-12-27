using UnityEngine;
namespace DG
{
    public class Zombie
    {
        public Vector3 p; public float yaw, hp, speed, hit; public bool dead; public readonly Body b; float t, wait, fall, fy, groan; Vector3 goal; bool chase; readonly Clip[] walk, run; readonly Clip idle; int n;
        static readonly string[] Who = { "z0", "z1", "z2", "z3", "z4", "z6", "z7", "z8" }; static int count;
        public Zombie(Transform parent)
        {
            string w = Who[count++ % Who.Length]; bool f = w == "z6" || w == "z7"; b = new Body(w, parent); string s = f ? "f_" : "m_"; walk = People.Clips(s + "walk_drunk"); if (!f && count % 2 == 0) walk = People.Clips("m_walk_bruised"); run = People.Clips(s + "walk_drunk", s + "run_injured"); idle = People.Clips(s + "idle_drunk_01")[0]; b.idle = idle; n = count;
        }
        public void Rise(Vector3 at) { p = at; yaw = Random.value * 360; hp = 100; dead = false; hit = fall = 0; chase = false; wait = Random.value * 3; goal = at; speed = Random.value < .22f ? Random.Range(3f, 3.9f) : Random.Range(.75f, 1.35f); b.gait = speed > 2 ? run : walk; b.root.gameObject.SetActive(true); }
        public void Hurt(float d, Vector3 dir, Game g) { if (dead) return; hp -= d; hit = 1; chase = true; g.Blood(p + Vector3.up * 1.35f, dir); if (hp <= 0) { dead = true; fall = 0; fy = Vector3.Dot(dir, Quaternion.Euler(0, yaw, 0) * Vector3.forward) > 0 ? 1 : -1; g.kills++; g.Play("rip", p, .5f); } }
        public void Tick(float dt, Game g, Vector3 cam)
        {
            float d = Vector3.Distance(p, g.hero.p), cd = Vector3.Distance(p, cam); bool draw = cd < 22 && (b.Seen || cd < 5) || (Time.frameCount + n) % (cd < 45 ? 2 : 4) == 0; hit = Mathf.MoveTowards(hit, 0, dt * 3.4f);
            if (dead) { fall += dt; float k = Mathf.Clamp01(fall / .75f); k = k * k * (1 + .18f * (1 - k) * 4); b.root.SetPositionAndRotation(new Vector3(p.x, g.city.Ground(p.x, p.z) + .12f * Mathf.Clamp01(k), p.z), Quaternion.Euler(0, yaw, 0) * Quaternion.Euler(86 * Mathf.Min(1, k) * fy, 0, 0)); if (fall > 14 || fall > 5 && cd > 26) g.Shelve(this); return; }
            t -= dt; if (t <= 0) { t = .3f + Random.value * .3f; if (!chase && d < (g.loud > 0 ? 34 : 15) && (d < 5 || g.city.Sees(p, g.hero.p))) { chase = true; g.Play(Random.value < .5f ? "z1" : "z10", p, .6f); } if (d > 60) g.Shelve(this); }
            Vector3 to = (chase ? g.hero.p : goal) - p; to.y = 0; float l = to.magnitude, v = 0; if (!chase) { if (l < .6f) { wait -= dt; if (wait <= 0) { wait = Random.Range(1f, 7f); goal = p + Quaternion.Euler(0, Random.value * 360, 0) * Vector3.forward * Random.Range(3f, 9f); } } else v = Mathf.Min(speed, .9f); } else v = l > 1.05f ? speed : 0;
            if (hit > .35f) v *= .2f; if (l > .2f && (v > 0 || chase)) yaw = Mathf.MoveTowardsAngle(yaw, Mathf.Atan2(to.x, to.z) * 57.29578f, dt * (chase ? 260 : 110)); if (v > 0) { var q = p + Quaternion.Euler(0, yaw, 0) * Vector3.forward * v * dt; foreach (var o in g.zeds) if (o != this && !o.dead) { var e = q - o.p; e.y = 0; float m = e.sqrMagnitude; if (m < .36f && m > 1e-5f) { m = Mathf.Sqrt(m); q += e / m * (.6f - m) * .5f; } } if (g.city.Push(ref q, .34f) && !chase) goal = q; p = q; }
            p.y = g.city.Ground(p.x, p.z); b.Tick(dt, p, yaw, draw); if (draw) Arms(chase ? Mathf.Clamp01((9 - d) / 4) : 0);
            if (chase && l < 1.25f) { wait -= dt; if (wait <= 0) { wait = 1.1f; g.hero.Hurt(11, g); } } groan -= dt; if (groan <= 0) { groan = Random.Range(5f, 16f); if (d < 24) g.Play(n % 3 == 0 ? "z14" : n % 3 == 1 ? "z20" : "z5", p, .35f); }
        }
        void Arms(float k)
        {
            if (hit > .01f) Body.Turn(b.B("Spine1"), Quaternion.AngleAxis(-26 * Mathf.Sin(hit * 3.14f), b.root.right)); if (k <= .01f) return; var F = b.root.forward; float w = Mathf.Sin(Time.time * 2.1f + n) * .12f;
            foreach (var s in new[] { "L", "R" }) { var side = b.root.right * (s == "L" ? -1 : 1); Body.Point(b.B(s + "_UpperArm"), b.B(s + "_Forearm"), F + Vector3.down * (.32f + w) + side * .16f, k * .85f); Body.Point(b.B(s + "_Forearm"), b.B(s + "_Hand"), F + Vector3.up * (.12f - w) - side * .08f, k * .85f); }
        }
    }
}
