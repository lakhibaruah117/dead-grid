using UnityEngine;
namespace DG
{
    public class Hero
    {
        public Vector3 p, vel; public float yaw, hp = 100, kick, heat; public readonly Body b; public readonly Rifle gun; public int mag = 5; public float load; float wait, hurt; public Zombie aim;
        public Hero(Transform parent) { b = new Body("hero", parent); b.gait = People.Clips("m_walk_slow_01", "m_walk_neutral_01", "m_walk_fast_01", "m_run_slow_01", "m_run_neutral_02", "m_run_fast_01"); b.idle = People.Clips("m_idle_breathe_01", "m_idle_neutral_01")[0]; gun = new Rifle(parent); }
        public void Hurt(float d, Game g) { hp -= d; hurt = 0; g.red = 1; g.Play("hit1", p, .7f); if (hp <= 0) g.Again(); }
        public void Tick(float dt, Game g, Vector2 stick, bool fire)
        {
            hurt += dt; if (hurt > 5) hp = Mathf.Min(100, hp + dt * 9); kick = Mathf.MoveTowards(kick, 0, dt * 4); wait -= dt; if (load > 0) { load -= dt; if (load <= 0) mag = 5; }
            var turn = Quaternion.Euler(0, g.cam.yaw, 0); float m = Mathf.Min(1, stick.magnitude); Vector3 want = m > .08f ? turn * new Vector3(stick.x, 0, stick.y).normalized * (m < .55f ? 1.55f : m < .9f ? 2.6f : 4.7f) : Vector3.zero;
            aim = null; if (fire || g.cam.hold > 0) { float best = .55f; Vector3 F = turn * Vector3.forward; foreach (var z in g.zeds) { if (z.dead) continue; var e = z.p - p; e.y = 0; float l = e.magnitude; if (l > 34 || l < .01f) continue; float s = Vector3.Dot(e / l, F) - l * .008f + (l < 4 ? .35f : 0); if (s > best && g.city.Sees(p, z.p)) { best = s; aim = z; } } }
            bool up = fire || wait > -1.2f && heat > 0; heat = Mathf.MoveTowards(heat, 0, dt); if (up) want = Vector3.ClampMagnitude(want, 2.3f); vel = Vector3.MoveTowards(vel, want, dt * (want.sqrMagnitude > vel.sqrMagnitude ? 13 : 18)); p += vel * dt; g.city.Push(ref p, .3f); p.y = Mathf.MoveTowards(p.y, g.city.Ground(p.x, p.z), dt * 1.4f);
            float to = up ? (aim != null ? Mathf.Atan2(aim.p.x - p.x, aim.p.z - p.z) * 57.29578f : g.cam.yaw) : vel.sqrMagnitude > .05f ? Mathf.Atan2(vel.x, vel.z) * 57.29578f : yaw; yaw = Mathf.LerpAngle(yaw, to, 1 - Mathf.Exp(-(up ? 14 : 9) * dt)); b.Tick(dt, p, yaw); float pitch = aim != null ? Mathf.Atan2(.35f, Mathf.Max(1, Vector3.Distance(aim.p, p))) * 57.3f : g.cam.pitch * .6f; gun.Hold(b, yaw, pitch, up && load <= 0, kick, dt);
            if (fire) { heat = 1.4f; if (mag == 0 && load <= 0) { load = 1.9f; g.Play("reload", p, .8f); } if (wait <= 0 && load <= 0 && gun.up > .85f) Shoot(g); }
        }
        void Shoot(Game g)
        {
            wait = .62f; kick = 1; mag--; Vector3 a = gun.Muzzle, d = aim != null ? (aim.p + Vector3.up * 1.35f - a).normalized : Quaternion.Euler(g.cam.pitch, yaw, 0) * Vector3.forward; var fl = new Vector3(d.x, 0, d.z).normalized; float reach = g.city.Look(a, fl, 60, 1.4f); Zombie hit = null; float best = reach;
            foreach (var z in g.zeds) { if (z.dead) continue; var e = z.p - a; e.y = 0; float t = Vector3.Dot(e, fl); if (t < 0 || t > best) continue; if ((e - fl * t).magnitude < .42f) { best = t; hit = z; } } hit?.Hurt(Random.value < .3f ? 120 : 62, fl, g); g.Flash(a, a + d * best); g.Play(Random.value < .5f ? "shot1" : "shot2", p, 1); g.loud = 3; g.cam.shake = 1; if (mag == 0) { load = 1.9f; g.Play("reload", p, .8f); }
        }
    }
    // behind the shoulder; never inside a wall
    public class Cam
    {
        public readonly Camera c; public float yaw = 20, pitch = 4, shake, hold; float dist = 3.4f, idle; Vector3 at; public bool auto;
        public Cam(Camera c) { this.c = c; }
        public void Turn(Vector2 d) { yaw += d.x; pitch = Mathf.Clamp(pitch - d.y, -28, 45); idle = 0; hold = 1.5f; }
        public void Tick(float dt, Game g)
        {
            var h = g.hero; idle += dt; hold -= dt; shake = Mathf.MoveTowards(shake, 0, dt * 5); if (g.fire && h.aim != null) yaw = Mathf.LerpAngle(yaw, Mathf.Atan2(h.aim.p.x - h.p.x, h.aim.p.z - h.p.z) * 57.29578f, 1 - Mathf.Exp(-3.2f * dt)); else if (idle > 1.6f && h.vel.magnitude > .5f && !g.fire) { float w = Mathf.DeltaAngle(yaw, Mathf.Atan2(h.vel.x, h.vel.z) * 57.29578f); yaw += Mathf.Clamp(w, -70, 70) * (Mathf.Abs(w) > 140 ? .2f : 1) * (1 - Mathf.Exp(-1.1f * dt)); }
            var q = Quaternion.Euler(0, yaw, 0); Vector3 B = q * Vector3.back, S = q * Vector3.right * .45f; float want = 3.4f * Mathf.Cos(pitch / 57.3f); want = Mathf.Min(want, Mathf.Min(g.city.Look(h.p, B, want + .5f, 1.9f), g.city.Look(h.p + S, B, want + .5f, 1.9f)) - .35f); want = Mathf.Max(.7f, want); dist = want < dist ? want : Mathf.Lerp(dist, want, 1 - Mathf.Exp(-3 * dt)); at = at == Vector3.zero ? h.p : Vector3.Lerp(at, h.p, 1 - Mathf.Exp(-18 * dt));
            var pos = at + S + B * dist + Vector3.up * (1.68f + Mathf.Sin(pitch / 57.3f) * 3.2f); pos.y = Mathf.Max(.35f, pos.y); c.transform.SetPositionAndRotation(pos, Quaternion.Euler(pitch * .82f + 3.5f - shake * 1.1f, yaw + Mathf.Sin(Time.time * 60) * shake * .25f, 0)); c.fieldOfView = c.aspect > 1 ? 50 : 66;
        }
    }
}
