using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Kfitsa
{
    /// v2.10: the painted UI pieces (panel, banner, dialog, buttons) and the effects that draw the logo.
    public static class Look
    {
        // Each piece stretches by its middle; the numbers are the corners in pixels: left, bottom, right, top
        static readonly Dictionary<string, Vector4> Borders = new Dictionary<string, Vector4>
        {
            { "ui_panel", new Vector4(46, 46, 46, 46) },
            { "ui_banner", new Vector4(112, 0, 112, 0) },
            { "ui_dialog", new Vector4(40, 62, 118, 40) },
            { "ui_button_blue", new Vector4(44, 0, 44, 0) },
            { "ui_button_green", new Vector4(44, 0, 44, 0) },
            { "ui_button_orange", new Vector4(44, 0, 44, 0) },
            { "ui_button_grey", new Vector4(44, 0, 44, 0) },
        };
        public static readonly Color BoardTint = new Color(.36f, .31f, .40f, .94f);
        public static readonly Color Ink = new Color(.14f, .16f, .24f, 1);

        public static Sprite Sprite(string piece) => Art.Sliced(piece, Borders[piece]);

        /// A stretched piece. Buttons and the banner keep their painted height, so their ends stay round however long they get.
        public static Image Piece(string piece, Transform parent, Vector2 anchor, Vector2 pos, Vector2 size)
        {
            var o = new GameObject(piece, typeof(Image));
            o.transform.SetParent(parent, false);
            var i = o.GetComponent<Image>(); i.raycastTarget = false;
            Set(i, piece, size.y);
            var r = i.rectTransform; r.anchorMin = r.anchorMax = anchor; r.anchoredPosition = pos; r.sizeDelta = size;
            return i;
        }

        public static void Set(Image i, string piece, float height)
        {
            var s = Sprite(piece);
            if (i.sprite != s) { i.sprite = s; i.type = Image.Type.Sliced; i.preserveAspect = false; }
            bool keepHeight = piece != "ui_panel" && piece != "ui_dialog";
            i.pixelsPerUnitMultiplier = keepHeight ? s.rect.height / Mathf.Max(1, height) : piece == "ui_dialog" ? 1.25f : 1;
        }
    }

    /// A vertical colour gradient over a text's letters (before its outline and shadow are added).
    public class TextGradient : BaseMeshEffect
    {
        public Color top = Color.white, bottom = Color.white;
        public override void ModifyMesh(VertexHelper vh)
        {
            if (!IsActive() || vh.currentVertCount == 0) return;
            var v = new UIVertex(); float lo = float.MaxValue, hi = float.MinValue;
            for (int i = 0; i < vh.currentVertCount; i++) { vh.PopulateUIVertex(ref v, i); lo = Mathf.Min(lo, v.position.y); hi = Mathf.Max(hi, v.position.y); }
            for (int i = 0; i < vh.currentVertCount; i++)
            {
                vh.PopulateUIVertex(ref v, i);
                var c = Color.Lerp(bottom, top, Mathf.InverseLerp(lo, hi, v.position.y));
                c.a *= v.color.a / 255f;
                v.color = c; vh.SetUIVertex(v, i);
            }
        }
    }

    /// A picture that fades out at its left and right edges, so neighbouring pictures blend into each other.
    /// uvRect picks the part of the texture shown (to cover the box without stretching).
    public class FadeImage : RawImage
    {
        public float fadeLeft, fadeRight;
        protected override void OnPopulateMesh(VertexHelper vh)
        {
            vh.Clear();
            var r = GetPixelAdjustedRect(); var uv = uvRect;
            float[] xs = { r.xMin, r.xMin + fadeLeft, r.xMax - fadeRight, r.xMax };
            float[] a = { fadeLeft > 0 ? 0 : 1, 1, 1, fadeRight > 0 ? 0 : 1 };
            for (int i = 0; i < 4; i++)
            {
                float u = uv.xMin + uv.width * (xs[i] - r.xMin) / r.width;
                var c = color; c.a *= a[i];
                vh.AddVert(new Vector3(xs[i], r.yMin), c, new Vector2(u, uv.yMin));
                vh.AddVert(new Vector3(xs[i], r.yMax), c, new Vector2(u, uv.yMax));
            }
            for (int i = 0; i < 3; i++) { int k = i * 2; vh.AddTriangle(k, k + 1, k + 3); vh.AddTriangle(k, k + 3, k + 2); }
        }

        /// Shows the middle of the texture, as much as covers the box at its own proportions.
        public void Cover(Vector2 box, float focusX = .5f)
        {
            if (texture == null) return;
            float ta = (float)texture.width / texture.height, ba = box.x / box.y;
            if (ba < ta) { float w = ba / ta; uvRect = new Rect(Mathf.Clamp(focusX - w / 2, 0, 1 - w), 0, w, 1); }
            else { float h = ta / ba; uvRect = new Rect(0, (1 - h) / 2, 1, h); }
        }
    }
}
