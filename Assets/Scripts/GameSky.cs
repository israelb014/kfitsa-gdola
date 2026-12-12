using System.Collections.Generic;
using UnityEngine;

namespace Kfitsa
{
    /// v2.10: the painted sky behind each level, the painted room behind the bonus rooms, and a few quiet particles per sky.
    /// All of it is drawing only: nothing here touches the simulation, its timing or its random numbers.
    public partial class Game
    {
        // The sky picture fills the screen height, plus a little margin so a screen shake never shows its edge
        const float SkyMargin = .25f;
        float skyTile;      // width of one picture in world units

        void BuildSky()
        {
            var s = Art.Tile("bg_" + Def.sky);
            float k = (2 * HalfH + 2 * SkyMargin) / s.bounds.size.y;
            skyTile = s.bounds.size.x * k;
            // Enough copies for the widest screen, plus one for the wrap
            int n = Mathf.CeilToInt(2 * HalfH * 2.4f / skyTile) + 2;
            for (int i = 0; i < n; i++)
            {
                var r = Art.Spawn("Sky", root, s, -100);
                r.transform.localScale = new Vector3(k, k, 1);
                sky.Add(r);
            }
            BuildAmbient();
        }

        /// The sky drifts at a quarter of the camera speed and wraps.
        void DrawSky(float dt)
        {
            float w = skyTile;
            float baseX = camX - HalfW - Mathf.Repeat((camX - HalfW) * .75f, w) - .01f;
            for (int i = 0; i < sky.Count; i++) sky[i].transform.position = new Vector3(baseX + i * w, camY - HalfH - SkyMargin, 0);
            DrawAmbient(dt);
        }

        void BuildRoomBackdrop()
        {
            if (grid.RoomStart < 0) return;
            // The painted room, as tall as the room and repeated along it; it is seamless left to right
            var s = Art.Tile("bg_room");
            float h = Mathf.Max(2 * HalfH, grid.RoomH + 3), k = h / s.bounds.size.y, w = s.bounds.size.x * k;
            int extra = Mathf.CeilToInt(2 * HalfW - (grid.W - grid.RoomStart));
            for (float x = grid.RoomStart; x < grid.W + Mathf.Max(0, extra); x += w - .02f)
            {
                var r = Art.Spawn("Room", root, s, -50);
                r.transform.position = new Vector3(x, 0, 0);
                r.transform.localScale = new Vector3(k, k, 1);
            }
            // A room narrower than a wide phone screen: the wall simply continues past the edge
            for (int c = 0; c < extra; c++)
                for (int r = 0; r < grid.RoomH; r++)
                    Art.Spawn("RoomWall", root, Art.Tile("t_stone_block_center"), -40).transform.position = new Vector3(grid.W + c, r, 0);
        }

        // ---- ambient particles ----

        class Mote { public SpriteRenderer view; public Vector2 at, vel; public float phase, size, alpha; }
        readonly List<Mote> motes = new List<Mote>();
        readonly System.Random moteRandom = new System.Random(7);
        string moteKind;

        float R(float a, float b) => a + (float)moteRandom.NextDouble() * (b - a);

        void BuildAmbient()
        {
            motes.Clear();
            // The sand storm of 2-1 has its own grains and stays exactly as it was
            moteKind = grid.Storm != null ? null : Def.sky switch
            {
                "hills" => "pollen", "trees" => "light", "desert" => "sand", "dusk" => "sand", "night" => "stars", "ember" => "ember",
                "snow" => "snow", "sea" => "bubbles", "mine" => "dust", "clouds" => "light", _ => null,
            };
            if (moteKind == null) return;
            int count = moteKind switch { "stars" => 26, "snow" => 46, "pollen" => 18, "light" => 16, "sand" => 26, "ember" => 26, "bubbles" => 18, _ => 18 };
            string art = moteKind switch { "stars" => "fx_star", "snow" => "fx_flake", "bubbles" => "fx_bubble", "ember" => "fx_ember", "sand" => "fx_sand", "dust" => "fx_dust", _ => "fx_mote" };
            for (int i = 0; i < count; i++)
            {
                var m = new Mote { view = Art.Spawn("Mote", root, Art.Center(art), -95), phase = R(0, 6.3f) };
                m.at = new Vector2(R(0, 1), R(0, 1));       // a place on the screen, 0 to 1 both ways
                switch (moteKind)
                {
                    case "stars": m.at.y = R(.45f, .98f); m.size = R(.25f, .5f); m.alpha = .9f; break;
                    case "snow": m.vel = new Vector2(R(-.012f, .004f), R(-.05f, -.03f)); m.size = R(.18f, .38f); m.alpha = .85f; break;
                    case "pollen": m.vel = new Vector2(R(.004f, .012f), R(-.004f, .006f)); m.size = R(.18f, .3f); m.alpha = .55f; break;
                    case "light": m.vel = new Vector2(R(-.004f, .004f), R(.006f, .014f)); m.size = R(.3f, .55f); m.alpha = .45f; break;
                    case "sand": m.vel = new Vector2(R(-.05f, -.025f), R(-.006f, .004f)); m.size = R(.12f, .22f); m.alpha = .6f; break;
                    case "ember": m.vel = new Vector2(R(-.006f, .01f), R(.025f, .05f)); m.size = R(.15f, .3f); m.alpha = .85f; break;
                    case "bubbles": m.vel = new Vector2(R(-.003f, .003f), R(.03f, .055f)); m.size = R(.2f, .42f); m.alpha = .6f; break;
                    default: m.vel = new Vector2(R(-.006f, .006f), R(-.004f, .004f)); m.size = R(.15f, .3f); m.alpha = .4f; break;
                }
                m.view.transform.localScale = Vector3.one * m.size;
                motes.Add(m);
            }
        }

        void DrawAmbient(float dt)
        {
            if (motes.Count == 0) return;
            float t = Time.unscaledTime, W = 2 * HalfW, H = 2 * HalfH;
            // They live on the screen and drift a little against the camera, like the sky
            float drift = camX * .25f / W, lift = camY * .15f / H;
            foreach (var m in motes)
            {
                if (!paused) m.at += m.vel * dt;
                float wob = moteKind == "snow" || moteKind == "bubbles" || moteKind == "light" ? Mathf.Sin(t * 1.3f + m.phase) * .006f : 0;
                float x = Mathf.Repeat(m.at.x - drift + wob, 1), y = Mathf.Repeat(m.at.y - lift, 1);
                if (moteKind == "stars") y = Mathf.Lerp(.45f, .98f, Mathf.InverseLerp(.45f, .98f, m.at.y));
                m.view.transform.position = new Vector3(camX - HalfW + x * W, camY - HalfH + y * H, 0);
                float a = m.alpha;
                if (moteKind == "stars") a *= .35f + .65f * (.5f + .5f * Mathf.Sin(t * 2.2f + m.phase * 3));
                else a *= Mathf.Clamp01(Mathf.Min(y, 1 - y) * 8);       // fade in and out at the screen's top and bottom
                if (moteKind == "pollen" || moteKind == "light") a *= .6f + .4f * Mathf.Sin(t * 1.7f + m.phase);
                var c = m.view.color; c.a = a; m.view.color = c;
            }
        }
    }
}
