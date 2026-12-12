using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Kfitsa
{
    /// v2.10: how the screens look. The menus sit on a painted board under a ribbon, every row on a button, and the title
    /// screen has a painted landscape and a logo drawn in code. Items, texts and navigation are the same as before.
    public partial class App
    {
        Image board;                    // the board behind a menu, grown to hold what the screen shows
        readonly List<RectTransform> boardItems = new List<RectTransform>();
        readonly List<Image> rowButtons = new List<Image>();
        Image ringA, ringB;             // the glow at both ends of the chosen row
        Text logo; float logoT;         // the title screen's logo and its bounce
        (Image hero, Image hat) titleHero;
        float pressT; int pressRow = -1;

        Vector2 CanvasSize => new Vector2(UnityEngine.Screen.width, UnityEngine.Screen.height) / hud.Scale;

        /// A picture that covers the whole screen at its own proportions.
        Image Cover(string art)
        {
            var b = hud.Picture(art, new Vector2(.5f, .5f), Vector2.zero, Vector2.one);
            var s = b.sprite.rect; var c = CanvasSize;
            float k = Mathf.Max(c.x / s.width, c.y / s.height);
            b.rectTransform.sizeDelta = new Vector2(s.width, s.height) * k;
            screenObjects.Add(b.gameObject);
            return b;
        }

        /// A point of the cover picture, in its own pixels from the top left, on the canvas.
        Vector2 CoverPoint(Image cover, Vector2 px)
        {
            var s = cover.sprite.rect; float k = cover.rectTransform.sizeDelta.x / s.width;
            return new Vector2((px.x - s.width / 2) * k, (s.height / 2 - px.y) * k);
        }

        void LookReset()
        {
            board = null; boardItems.Clear(); rowButtons.Clear(); ringA = ringB = null; logo = null; titleHero = default; pressRow = -1;
        }

        void MakeBoard()
        {
            board = Look.Piece("ui_panel", hud.Canvas, new Vector2(.5f, .5f), Vector2.zero, new Vector2(10, 10));
            board.color = Look.BoardTint;
            screenObjects.Add(board.gameObject);
        }

        /// The title of a screen on the ribbon.
        void Ribbon(string title, float y)
        {
            var t = hud.Label(84, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), new Vector2(0, y + 8), new Vector2(1800, 120));
            t.text = Rtl.V(title); t.GetComponent<Outline>().effectDistance = new Vector2(4, -4);
            float w = Mathf.Max(560, t.preferredWidth + 300);
            var r = Look.Piece("ui_banner", hud.Canvas, new Vector2(.5f, .5f), new Vector2(0, y), new Vector2(w, 158));
            screenObjects.Add(r.gameObject); screenObjects.Add(t.gameObject);
            t.transform.SetAsLastSibling();
        }

        /// Grows the board to hold everything on it, with a margin.
        void FitBoard()
        {
            if (board == null) return;
            float x0 = float.MaxValue, x1 = float.MinValue, y0 = float.MaxValue, y1 = float.MinValue;
            foreach (var r in boardItems)
            {
                if (r == null || !r.gameObject.activeInHierarchy) continue;
                Vector2 size = r.sizeDelta, at = r.anchoredPosition;
                var t = r.GetComponent<Text>();
                if (t != null)
                {
                    if (string.IsNullOrEmpty(t.text)) continue;
                    size = new Vector2(t.preferredWidth, t.preferredHeight);
                    if (t.alignment == TextAnchor.MiddleRight) at.x -= size.x / 2;
                }
                x0 = Mathf.Min(x0, at.x - size.x / 2); x1 = Mathf.Max(x1, at.x + size.x / 2);
                y0 = Mathf.Min(y0, at.y - size.y / 2); y1 = Mathf.Max(y1, at.y + size.y / 2);
            }
            if (x0 > x1) { board.gameObject.SetActive(false); return; }
            board.gameObject.SetActive(true);
            float half = Mathf.Max(Mathf.Abs(x0), Mathf.Abs(x1)) + 70;       // centred, so the menu stays in the middle
            half = Mathf.Min(half, CanvasSize.x / 2 - 20);
            board.rectTransform.anchoredPosition = new Vector2(0, (y0 + y1) / 2 + 6);
            board.rectTransform.sizeDelta = new Vector2(2 * half, y1 - y0 + 92);
        }

        static bool IsBack(string label) => label == "חזרה" || label == "יציאה";

        /// The buttons under the rows: blue, grey for the way out, orange for the chosen one, all one width.
        void PaintButtons()
        {
            if (rowButtons.Count != rows.Count) return;
            float w = 520;
            for (int i = 0; i < rows.Count; i++) if (!Wide(i)) w = Mathf.Max(w, rows[i].preferredWidth + 150);
            for (int i = 0; i < rows.Count; i++)
            {
                var b = rowButtons[i]; bool on = i == cursor;
                float h = b.rectTransform.sizeDelta.y;
                string piece = on ? "ui_button_orange" : IsBack(items[i].label()) ? "ui_button_grey" : "ui_button_blue";
                Look.Set(b, piece, h);
                var at = rows[i].rectTransform.anchoredPosition;
                b.rectTransform.anchoredPosition = at;
                b.rectTransform.sizeDelta = new Vector2(Wide(i) ? rows[i].preferredWidth + 110 : w, h);
            }
        }

        bool Wide(int i) => items[i].set != null || items[i].pick != null;

        /// Every frame on a menu: the chosen row breathes, its rings glow, a pressed row squeezes, the logo bounces.
        void AnimateLook(float dt)
        {
            FitBoard();
            float t = Time.unscaledTime;
            if (rowButtons.Count == rows.Count && rows.Count > 0 && items != null)
            {
                pressT = Mathf.Max(0, pressT - dt);
                for (int i = 0; i < rows.Count; i++)
                {
                    float k = 1;
                    if (i == cursor) k = 1 + .025f * Mathf.Sin(t * 5);
                    if (i == pressRow && pressT > 0) k *= 1 - .08f * Mathf.Sin(pressT / .16f * Mathf.PI);
                    rowButtons[i].rectTransform.localScale = rows[i].rectTransform.localScale = new Vector3(k, k, 1);
                }
                if (ringA != null && cursor < rowButtons.Count)
                {
                    var b = rowButtons[cursor].rectTransform; float half = b.sizeDelta.x / 2 * b.localScale.x, h = b.sizeDelta.y * 1.25f;
                    float glow = .75f + .25f * Mathf.Sin(t * 5);
                    foreach (var (ring, side) in new[] { (ringA, 1), (ringB, -1) })
                    {
                        ring.rectTransform.anchoredPosition = b.anchoredPosition + new Vector2(side * half, 0);
                        ring.rectTransform.sizeDelta = new Vector2(h, h) * (1 + .06f * Mathf.Sin(t * 5));
                        ring.rectTransform.localEulerAngles = new Vector3(0, 0, side * t * 40);
                        ring.color = new Color(1, 1, 1, glow);
                    }
                }
            }
            if (logo != null)
            {
                // A drop and a bounce when the screen opens, then a slow breath
                logoT += dt;
                float s = logoT < .7f ? EaseOutBack(Mathf.Clamp01(logoT / .7f)) : 1 + .012f * Mathf.Sin((logoT - .7f) * 2.2f);
                logo.rectTransform.localScale = new Vector3(s, s, 1);
            }
            if (titleHero.hero != null)
            {
                string pose = (int)(t * 1.6f) % 4 == 3 ? "cheer2" : "cheer1";
                var want = Art.Center(Outfit.HeroSprite('b', pose));
                if (titleHero.hero.sprite != want) { titleHero.hero.sprite = want; Outfit.Place(titleHero.hat, titleHero.hero, 'b', pose); }
            }
        }

        static float EaseOutBack(float x) { const float c1 = 1.9f, c3 = c1 + 1; return x <= 0 ? 0 : 1 + c3 * Mathf.Pow(x - 1, 3) + c1 * Mathf.Pow(x - 1, 2); }

        void PressRow(int i) { pressRow = i; pressT = .16f; }

        /// The logo: big round letters, a gold to orange gradient, a thick dark outline and a soft shadow.
        void Logo(Vector2 at)
        {
            var o = new GameObject("Logo", typeof(Text));
            o.transform.SetParent(hud.Canvas, false);
            var t = o.GetComponent<Text>();
            t.font = Resources.Load<Font>("Fonts/Rubik"); t.fontSize = 176; t.fontStyle = FontStyle.Bold; t.alignment = TextAnchor.MiddleCenter;
            t.horizontalOverflow = HorizontalWrapMode.Overflow; t.verticalOverflow = VerticalWrapMode.Overflow; t.raycastTarget = false;
            t.text = Rtl.V("קפיצה גדולה");
            var g = o.AddComponent<TextGradient>(); g.top = new Color(1, .93f, .42f); g.bottom = new Color(1, .52f, .12f);
            var ink = new Color(.24f, .12f, .06f, 1);
            foreach (var d in new[] { new Vector2(7, -7), new Vector2(-7, 7), new Vector2(5, 5), new Vector2(-5, -5) })
            {
                var ol = o.AddComponent<Outline>(); ol.effectColor = ink; ol.effectDistance = d; ol.useGraphicAlpha = true;
            }
            foreach (var (d, a) in new[] { (new Vector2(6, -12), .28f), (new Vector2(10, -18), .16f), (new Vector2(14, -24), .08f) })
            {
                var sh = o.AddComponent<Shadow>(); sh.effectColor = new Color(.1f, .05f, .12f, a); sh.effectDistance = d;
            }
            var r = t.rectTransform; r.anchorMin = r.anchorMax = new Vector2(.5f, .5f); r.anchoredPosition = at; r.sizeDelta = new Vector2(1600, 240);
            screenObjects.Add(o);
            logo = t; logoT = 0;
        }
    }
}
