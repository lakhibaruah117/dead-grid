using System.Collections.Generic; using UnityEngine; using UnityEngine.UI;
namespace DG
{
    // thumb left: walk. Anywhere right: look round. The red button: shoot
    public class Hud
    {
        readonly Game g; readonly Canvas cv; readonly RectTransform root, ring, knob, fireR, hpR; readonly Text fps, info, say, toast, result; readonly Image red; readonly List<(RectTransform, System.Action)> taps = new List<(RectTransform, System.Action)>(); public Vector2 stick, look; public bool fire; int left = -1, right = -1, gun = -1; Vector2 from; float acc, worst, toastT; int n; bool hidden, shotFire; static Font font; static Sprite disc;
        public Hud(Game g)
        {
            this.g = g; font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf"); disc = Disc(); cv = new GameObject("Hud").AddComponent<Canvas>(); cv.renderMode = RenderMode.ScreenSpaceOverlay; var s = cv.gameObject.AddComponent<CanvasScaler>(); s.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize; s.referenceResolution = new Vector2(900, 900); s.matchWidthOrHeight = .5f; s.screenMatchMode = CanvasScaler.ScreenMatchMode.Expand; root = (RectTransform)cv.transform;
            red = Img(root, new Color(.6f, 0, 0, 0), null); Full(red.rectTransform); fps = Txt(root, 30, TextAnchor.UpperLeft); Put(fps.rectTransform, 0, 1, 40, -34, 420, 50); info = Txt(root, 24, TextAnchor.UpperLeft); Put(info.rectTransform, 0, 1, 40, -76, 520, 90);
            var hb = Img(root, new Color(0, 0, 0, .45f), null); Put(hb.rectTransform, 0, 1, 40, -150, 260, 14); hpR = Img(hb.rectTransform, new Color(.86f, .3f, .24f), null).rectTransform; hpR.anchorMin = Vector2.zero; hpR.anchorMax = Vector2.one; hpR.offsetMin = hpR.offsetMax = Vector2.zero;
            ring = Img(root, new Color(1, 1, 1, .13f), disc).rectTransform; ring.sizeDelta = new Vector2(210, 210); knob = Img(root, new Color(1, 1, 1, .4f), disc).rectTransform; knob.sizeDelta = new Vector2(92, 92); ring.gameObject.SetActive(false); knob.gameObject.SetActive(false);
            fireR = Img(root, new Color(.8f, .22f, .16f, .62f), disc).rectTransform; Put(fireR, 1, 0, -130, 130, 170, 170, .5f, .5f); Button("Day / Night", -120, -60, () => g.Next()); Button("Speed test", -120, -132, () => g.StartTest()); say = Txt(root, 40, TextAnchor.MiddleCenter); Full(say.rectTransform); toast = Txt(root, 30, TextAnchor.MiddleCenter); Put(toast.rectTransform, .5f, .72f, 0, 0, 800, 60, .5f, .5f); result = Txt(root, 36, TextAnchor.MiddleCenter); result.color = new Color(1, .85f, .4f); Put(result.rectTransform, .5f, .5f, 0, 60, 860, 160, .5f, .5f);
        }
        static Sprite Disc() { int S = 128; var t = new Texture2D(S, S, TextureFormat.RGBA32, false); var c = new Color32[S * S]; for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) { float d = Vector2.Distance(new Vector2(x + .5f, y + .5f), new Vector2(S / 2f, S / 2f)); c[y * S + x] = new Color32(255, 255, 255, (byte)(255 * Mathf.Clamp01(S / 2f - d))); } t.SetPixels32(c); t.Apply(); return Sprite.Create(t, new Rect(0, 0, S, S), new Vector2(.5f, .5f)); }
        static Image Img(Transform p, Color c, Sprite s) { var i = new GameObject("i").AddComponent<Image>(); i.transform.SetParent(p, false); i.color = c; i.sprite = s; i.raycastTarget = false; return i; }
        static Text Txt(Transform p, int size, TextAnchor a) { var t = new GameObject("t").AddComponent<Text>(); t.transform.SetParent(p, false); t.font = font; t.fontSize = size; t.alignment = a; t.color = Color.white; t.raycastTarget = false; t.horizontalOverflow = HorizontalWrapMode.Overflow; t.verticalOverflow = VerticalWrapMode.Overflow; var o = t.gameObject.AddComponent<Shadow>(); o.effectColor = new Color(0, 0, 0, .8f); return t; }
        static void Full(RectTransform r) { r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.offsetMin = r.offsetMax = Vector2.zero; }
        static void Put(RectTransform r, float ax, float ay, float x, float y, float w, float h, float px = -1, float py = -1) { r.anchorMin = r.anchorMax = new Vector2(ax, ay); r.pivot = new Vector2(px < 0 ? ax : px, py < 0 ? ay : py); r.anchoredPosition = new Vector2(x, y); r.sizeDelta = new Vector2(w, h); }
        void Button(string s, float x, float y, System.Action a) { var i = Img(root, new Color(0, 0, 0, .5f), null); Put(i.rectTransform, 1, 1, x, y, 200, 58, .5f, .5f); var t = Txt(i.transform, 26, TextAnchor.MiddleCenter); t.text = s; Full(t.rectTransform); taps.Add((i.rectTransform, a)); }
        public void Say(string s) => say.text = s; public void Toast(string s) { toast.text = s; toastT = 4; } public void Result(string s) => result.text = s; public void Hide(bool h) { hidden = h; cv.enabled = !h; }
        static bool In(RectTransform r, Vector2 p) => RectTransformUtility.RectangleContainsScreenPoint(r, p, null);
        public void Tick(float dt)
        {
            acc += dt; n++; worst = Mathf.Max(worst, dt); if (acc > .5f) { fps.text = $"{n / acc:0} FPS   slowest {worst * 1000:0} ms"; acc = worst = 0; n = 0; } toastT -= dt; if (toastT < 0) toast.text = ""; if (g.hero != null) { info.text = $"Killed {g.kills}     Rifle {(g.hero.load > 0 ? "loading" : g.hero.mag + " / 5")}"; hpR.anchorMax = new Vector2(Mathf.Clamp01(g.hero.hp / 100), 1); red.color = new Color(.6f, 0, 0, g.red * .3f); }
            look = Vector2.zero; if (hidden) return; float k = 150f / Mathf.Min(Screen.width, Screen.height); if (Input.touchCount == 0 && !Application.isMobilePlatform) { stick = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")); fire = Input.GetKey(KeyCode.Space); return; } bool any = false, sR = false, gR = false;
            for (int i = 0; i < Input.touchCount; i++)
            {
                var t = Input.GetTouch(i); var p = t.position; if (t.phase == TouchPhase.Began) { result.text = ""; bool done = false; foreach (var q in taps) if (In(q.Item1, p)) { q.Item2(); done = true; break; } if (done) continue; if (In(fireR, p)) gun = t.fingerId; else if (p.x < Screen.width * .45f && left < 0) { left = t.fingerId; from = p; } else if (right < 0) right = t.fingerId; }
                bool end = t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled; if (t.fingerId == left) { if (end) left = -1; else { any = true; float R = 90 * cv.scaleFactor; var d = p - from; if (d.magnitude > R * 1.35f) from = p - d.normalized * R * 1.35f; stick = Vector2.ClampMagnitude(d / R, 1); ring.position = from; knob.position = from + Vector2.ClampMagnitude(d, R); } }
                else if (t.fingerId == right) { if (end) right = -1; else { sR = true; look += t.deltaPosition * k; } } else if (t.fingerId == gun) { if (end) gun = -1; else { gR = true; look += t.deltaPosition * k; } }
            }
            if (!any) { left = -1; stick = Vector2.zero; } if (!sR) right = -1; if (!gR) gun = -1; fire = gR; if (ring.gameObject.activeSelf != any) { ring.gameObject.SetActive(any); knob.gameObject.SetActive(any); }
        }
    }
}
