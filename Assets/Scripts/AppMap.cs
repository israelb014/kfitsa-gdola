using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Kfitsa
{
    /// The world map: a drawn path from level to level that the hero walks along. It runs right to left, like the language.
    /// Each stop shows the stars and secrets still missing, and a level just finished opens the way to the next one.
    public partial class App
    {
        const float MapRight = 720, MapLeft = -720, MapLow = -40, MapHigh = 130, MapWalk = 560, MapReveal = 900;

        /// Evenly spread from right to left, zigzagging up and down; the last stop sits a little lower.
        static Vector2 Layout(int i, int n) => new Vector2(Mathf.Lerp(MapRight, MapLeft, i / (n - 1f)), i == n - 1 ? 20 : i % 2 == 0 ? MapLow : MapHigh);

        // v2.4: two pages. The first holds worlds 1 to 3; the hidden world has a page of its own, open once
        // every star of the first page is found.
        public static int MainCount => System.Array.FindIndex(Levels.All, d => d.hidden) is int k && k >= 0 ? k : Levels.All.Length;
        int pageFirst, pageEnd;          // the levels on the page shown, both ends included
        bool HiddenPage => pageFirst >= MainCount && !HolidayPage;
        bool HolidayPage => Levels.HolidayFirst >= 0 && pageFirst == Levels.HolidayFirst;
        Vector2 Node(int level) => Layout(level - pageFirst, pageEnd - pageFirst + 1);
        public bool HiddenOpen
        {
            get
            {
                if (MainCount >= Levels.All.Length) return false;
                for (int i = 0; i < MainCount; i++) if (Bits(save.stars[i]) < 3) return false;
                return true;
            }
        }
        public int MainStarsMissing { get { int n = 0; for (int i = 0; i < MainCount; i++) n += 3 - Bits(save.stars[i]); return n; } }
        void SetPage()
        {
            if (mapCursor >= MainCount && !Levels.All[mapCursor].Extra && !HiddenOpen) mapCursor = MainCount - 1;
            if (Levels.All[mapCursor].Holiday) { pageFirst = Levels.HolidayFirst; pageEnd = Levels.All.Length - 1; return; }
            bool hidden = mapCursor >= MainCount && !Levels.All[mapCursor].Bonus;
            pageFirst = hidden ? MainCount : 0; pageEnd = hidden ? Levels.StoryCount - 1 : MainCount - 1;
        }

        static int[] secretTotals;
        /// How many secrets each level hides: the bonus room's door, then every hidden block.
        public static int SecretTotal(int level)
        {
            if (secretTotals == null)
            {
                secretTotals = new int[Levels.All.Length];
                for (int i = 0; i < secretTotals.Length; i++)
                {
                    var g = Grid2.Parse(Levels.Text(Levels.All[i].file));
                    secretTotals[i] = (g.HasDoor ? 1 : 0) + g.Blocks.FindAll(b => b.c < g.MainW && (b.kind == BlockKind.HiddenCoin || b.kind == BlockKind.HiddenLife)).Count;
                }
            }
            return secretTotals[level];
        }

        static int Bits(int v) { int n = 0; for (; v != 0; v >>= 1) n += v & 1; return n; }

        // The path as a smooth line through the stops, measured in pixels along its length
        readonly List<Vector2> pathPts = new List<Vector2>();
        readonly List<float> pathLen = new List<float>();
        float[] nodeAt;
        float mapAt, mapReveal, mapWait, mapStep;
        int mapFrom = -1;
        bool mapEnter;
        public bool mapHold;      // screenshots: the map stops on the frame the tour stepped to
        Image mapHero, mapHat, trialBox, pageBox, shopBox; Text trialText; Text mapInfo, mapMissing, mapStats;
        readonly List<(Image dot, float at)> mapDots = new List<(Image, float)>();
        readonly List<(Image icon, Image glow, int level)> mapNodes = new List<(Image, Image, int)>();
        readonly List<float> mapPop = new List<float>();
        // v2.10: the painted stops stand a little higher than the old blocks, so the hero's feet meet their top
        static readonly Vector2 NodeLift = new Vector2(0, 14), NodeSize = new Vector2(138, 115);
        readonly List<Image> mapFlags = new List<Image>(), mapSigns = new List<Image>();
        Image infoBoard;

        // ---- v2.8: bonus stops, above the path between their level and the next ----
        readonly List<(Image icon, Image glow, int level)> bonusNodes = new List<(Image, Image, int)>();
        public bool BonusOpen(int level) => Levels.All[level].Bonus && save.best[Levels.ParentOf(level)] > 0;
        /// Where the hero stands for a level: a bonus stop's hero waits on the path at its parent.
        int PathStop(int level) => Levels.All[level].Bonus ? Levels.ParentOf(level) : level;
        Vector2 BonusNode(int level) { int p = Levels.ParentOf(level); return new Vector2((Node(p).x + Node(Mathf.Min(p + 1, pageEnd)).x) / 2, 262); }
        public static Vector2 BonusNodePos(int level) { int p = Levels.ParentOf(level); return new Vector2((NodePos(p).x + NodePos(p + 1).x) / 2, 262); }

        void BuildBonusStops()
        {
            bonusNodes.Clear();
            if (HiddenPage || HolidayPage) return;
            for (int b = Levels.StoryCount; b < Levels.All.Length; b++)
            {
                if (!Levels.All[b].Bonus) continue;
                int p = Levels.ParentOf(b);
                if (p < pageFirst || p > pageEnd) continue;
                var at = BonusNode(b);
                // A short dotted trail up from the path
                for (int k = 1; k <= 3; k++)
                {
                    var dot = hud.Picture("ui_path_dot", new Vector2(.5f, .5f), Vector2.Lerp(Node(p) + new Vector2(0, 60), at, k / 4f), new Vector2(26, 18));
                    dot.color = BonusOpen(b) ? Color.white : new Color(.45f, .45f, .5f, .8f); screenObjects.Add(dot.gameObject);
                }
                var glow = hud.Picture("ui_select_ring", new Vector2(.5f, .5f), at, new Vector2(130, 130)); screenObjects.Add(glow.gameObject);
                // v2.10: a small stone stop, with the level's own sign on it
                var stone = hud.Picture(BonusOpen(b) ? "ui_node" : "ui_node_locked", new Vector2(.5f, .5f), at + new Vector2(0, -16), new Vector2(104, 86)); screenObjects.Add(stone.gameObject);
                var icon = hud.Picture(!BonusOpen(b) ? "ui_lock" : save.best[b] > 0 ? "block_empty" : "block_strong_coin", new Vector2(.5f, .5f), at + new Vector2(0, 14), BonusOpen(b) ? new Vector2(52, 52) : new Vector2(34, 44));
                screenObjects.Add(icon.gameObject);
                bonusNodes.Add((icon, glow, b));
                if (!BonusOpen(b)) continue;
                for (int k = 0; k < 3; k++)
                {
                    var star = hud.Picture((save.stars[b] >> k & 1) != 0 ? "ui_star" : "ui_star_empty", new Vector2(.5f, .5f), at + new Vector2(62, 30 - k * 28), new Vector2(30, 30));
                    screenObjects.Add(star.gameObject);
                }
            }
        }

        int MapLast => HolidayPage ? pageEnd : Mathf.Min(HiddenPage ? Mathf.Max(save.unlocked, pageFirst) : save.unlocked, pageEnd);
        public bool MapWalking => Mathf.Abs(mapAt - nodeAt[PathStop(mapCursor)]) > .5f;
        public float MapHeroX => mapHero.rectTransform.anchoredPosition.x;

        void BuildPath()
        {
            pathPts.Clear(); pathLen.Clear(); nodeAt = new float[Levels.All.Length];
            pathPts.Add(Node(pageFirst)); pathLen.Add(0); nodeAt[pageFirst] = 0;
            float len = 0;
            const int Steps = 24;
            for (int i = pageFirst + 1; i <= pageEnd; i++)
            {
                Vector2 p0 = Node(Mathf.Max(pageFirst, i - 2)), p1 = Node(i - 1), p2 = Node(i), p3 = Node(Mathf.Min(pageEnd, i + 1));
                for (int k = 1; k <= Steps; k++)
                {
                    float t = k / (float)Steps, t2 = t * t, t3 = t2 * t;
                    var q = .5f * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
                    q.y += Mathf.Sin(t * Mathf.PI) * 40;      // each leg bows upward a little, like a trail over a hill
                    len += Vector2.Distance(q, pathPts[pathPts.Count - 1]);
                    pathPts.Add(q); pathLen.Add(len);
                }
                nodeAt[i] = len;
            }
        }

        Vector2 PathPoint(float d)
        {
            d = Mathf.Clamp(d, 0, pathLen[pathLen.Count - 1]);
            int lo = 0, hi = pathLen.Count - 1;
            while (hi - lo > 1) { int m = (lo + hi) / 2; if (pathLen[m] <= d) lo = m; else hi = m; }
            float span = pathLen[hi] - pathLen[lo];
            return Vector2.Lerp(pathPts[lo], pathPts[hi], span > 0 ? (d - pathLen[lo]) / span : 0);
        }

        public void ShowMap()
        {
            EndTrial();
            ClearScreen();
            hud.Show(false); screen = Screen.Map;
            Sound.Music("m_map");
            Backdrop(.0f, "bg_hills");
            SetPage();
            BuildPath();
            mapDots.Clear(); mapNodes.Clear(); mapPop.Clear(); mapFlags.Clear(); mapSigns.Clear();
            int last = MapLast;
            // Coming back from a finished level: the hero starts there, and the new part of the path draws itself
            bool walkOn = mapFrom >= pageFirst && mapFrom < mapCursor;
            mapAt = nodeAt[walkOn ? mapFrom : PathStop(mapCursor)];
            mapReveal = walkOn ? nodeAt[mapFrom] : nodeAt[last];
            mapWait = walkOn ? .6f : 0;
            mapFrom = -1; mapEnter = false;

            RefreshHolidays();
            // Each world gets its own patch of sky behind its stops; neighbours meet halfway between their stops and blend
            // into each other. The first world reaches the right edge of the screen and the last one the left.
            var canvas = CanvasSize; const float Blend = 140;
            for (int at = pageFirst; at <= pageEnd; at++)
            {
                int w = Levels.All[at].world;
                if (at > pageFirst && Levels.All[at - 1].world == w) continue;
                int a = at, b = System.Array.FindLastIndex(Levels.All, d => d.world == w);
                int end = pageEnd;
                bool first = a == pageFirst, final = b == end;
                float x0 = first ? canvas.x / 2 : (Node(a - 1).x + Node(a).x) / 2 + Blend / 2, x1 = final ? -canvas.x / 2 : (Node(b).x + Node(b + 1).x) / 2 - Blend / 2;
                var o = new GameObject("Patch", typeof(FadeImage)); o.transform.SetParent(hud.Canvas, false);
                var patch = o.GetComponent<FadeImage>(); patch.raycastTarget = false;
                patch.texture = Resources.Load<Texture2D>("Art/bg_" + Levels.All[a].sky);
                patch.fadeRight = first ? 0 : Blend;        // drawn over the world before it, fading in across the meeting
                var box = new Vector2(x0 - x1, canvas.y);
                var pr = patch.rectTransform; pr.anchorMin = pr.anchorMax = new Vector2(.5f, .5f); pr.anchoredPosition = new Vector2((x0 + x1) / 2, 0); pr.sizeDelta = box;
                patch.Cover(box, .5f);
                screenObjects.Add(o);
                if (Levels.All[a].Holiday) continue;     // each holiday is a world of one stop, named under it
                float mid = (x0 + x1) / 2 + (first ? -60 : final ? 60 : 0) + (first ? 0 : Blend / 4);
                var tag = Look.Piece("ui_banner", hud.Canvas, new Vector2(.5f, .5f), new Vector2(mid, 330), new Vector2(300, 84));
                screenObjects.Add(tag.gameObject);
                var name = hud.Label(40, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), new Vector2(mid, 334), new Vector2(x0 - x1, 60));
                name.text = Rtl.V(Levels.All[a].hidden ? "עולם נסתר" : "עולם " + w); name.color = Color.white;
                tag.rectTransform.sizeDelta = new Vector2(name.preferredWidth + 170, 84);
                screenObjects.Add(name.gameObject);
            }
            // The page's name on the ribbon, at the top
            var ribbonText = HolidayPage ? "שלבי החגים" : HiddenPage ? "ארץ הצבעים" : "מפת המסע";
            var rib = Look.Piece("ui_banner", hud.Canvas, new Vector2(.5f, .5f), new Vector2(0, 432), new Vector2(560, 140)); screenObjects.Add(rib.gameObject);
            var title = Line(ribbonText, 68, 440);
            title.GetComponent<Outline>().effectDistance = new Vector2(4, -4);
            rib.rectTransform.sizeDelta = new Vector2(title.preferredWidth + 280, 140);
            // Dots along the path, spaced evenly, leaving room around each stop
            for (float d = 0; d <= pathLen[pathLen.Count - 1]; d += 30)
            {
                bool nearStop = false;
                for (int i = pageFirst; i <= pageEnd; i++) nearStop |= Mathf.Abs(d - nodeAt[i]) < 58;
                if (nearStop) continue;
                var dot = hud.Picture("ui_path_dot", new Vector2(.5f, .5f), PathPoint(d) + new Vector2(0, -4), new Vector2(30, 21));
                screenObjects.Add(dot.gameObject);
                mapDots.Add((dot, d));
            }
            for (int i = pageFirst; i <= pageEnd; i++)
            {
                var glow = hud.Picture("ui_select_ring", new Vector2(.5f, .5f), Node(i) + NodeLift, new Vector2(176, 176));
                screenObjects.Add(glow.gameObject);
                var n = hud.Picture("ui_node_locked", new Vector2(.5f, .5f), Node(i) + NodeLift, NodeSize);
                screenObjects.Add(n.gameObject);
                mapNodes.Add((n, glow, i)); mapPop.Add(0);
                // On top of the stone: the flag of a finished level, or the holiday's picture
                var flag = hud.Picture("ui_flag", new Vector2(.5f, .5f), Node(i) + NodeLift + new Vector2(-50, 52), new Vector2(50, 54));
                screenObjects.Add(flag.gameObject); flag.enabled = false; mapFlags.Add(flag);
                var sign = Levels.All[i].Holiday ? hud.Picture(Holidays.All[Levels.All[i].holiday].icon, new Vector2(.5f, .5f), Node(i) + NodeLift + new Vector2(0, 34), new Vector2(62, 62)) : null;
                if (sign != null) { screenObjects.Add(sign.gameObject); sign.enabled = false; }
                mapSigns.Add(sign);
                var t = hud.Label(40, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), Node(i) + new Vector2(0, -92), new Vector2(240, 60));
                t.text = Rtl.V(Levels.All[i].Code); screenObjects.Add(t.gameObject);
                if (i > last) continue;
                for (int k = 0; k < 3; k++)
                {
                    var star = hud.Picture((save.stars[i] >> k & 1) != 0 ? "ui_star" : "ui_star_empty", new Vector2(.5f, .5f), Node(i) + new Vector2((k - 1) * 42, -140 + (k == 1 ? -6 : 0)), new Vector2(42, 42));
                    screenObjects.Add(star.gameObject);
                }
                int total = SecretTotal(i), got = Mathf.Min(total, Bits(save.found[i]));
                if (total == 0) continue;
                var door = hud.Picture("door_closed", new Vector2(.5f, .5f), Node(i) + new Vector2(28, -186), new Vector2(34, 34));
                door.color = got == total ? Color.white : new Color(.6f, .62f, .7f);
                screenObjects.Add(door.gameObject);
                var count = hud.Label(28, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), Node(i) + new Vector2(-18, -186), new Vector2(80, 40));
                count.text = got + "/" + total; count.color = got == total ? new Color(1, .9f, .4f) : Color.white;
                screenObjects.Add(count.gameObject);
            }
            BuildBonusStops();
            (mapHero, mapHat) = HeroPicture('s', "stand", Vector2.zero, new Vector2(100, 120));
            if (newOutfit != null) { Line(newOutfit, 40, -245, new Color(1, .86f, .3f)); newOutfit = null; }
            // The information about the chosen stop, on the board
            infoBoard = Look.Piece("ui_panel", hud.Canvas, new Vector2(.5f, .5f), new Vector2(0, -357), new Vector2(1100, 196));
            infoBoard.color = Look.BoardTint; screenObjects.Add(infoBoard.gameObject);
            mapInfo = Line("", 52, -300);
            mapMissing = Line("", 38, -362);
            mapStats = Line("", 36, -414);
            // The time trial button: a dark box at the left, live for finished levels that are not bosses
            trialBox = Look.Piece("ui_button_blue", hud.Canvas, new Vector2(.5f, .5f), new Vector2(-760, -330), new Vector2(330, 110));
            screenObjects.Add(trialBox.gameObject);
            trialText = hud.Label(30, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), Vector2.zero, new Vector2(320, 100), trialBox.transform, new Vector2(.5f, .5f));
            BuildHolidayBox();
            // v2.6: the coin shop, at the top left
            shopBox = Look.Piece("ui_button_orange", hud.Canvas, new Vector2(.5f, .5f), new Vector2(-760, 420), new Vector2(330, 110));
            screenObjects.Add(shopBox.gameObject);
            var st = hud.Label(30, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), new Vector2(0, 0), new Vector2(320, 100), shopBox.transform, new Vector2(.5f, .5f));
            st.text = Rtl.V("חנות" + (TouchUi.Available ? "" : "  (B)") + "\nמטבעות: " + save.wallet); st.color = Color.white;
            var sc = hud.Picture("ui_coin", new Vector2(.5f, .5f), new Vector2(-122, 0), new Vector2(54, 54), shopBox.transform); sc.transform.SetAsFirstSibling();
            // The way between the pages: shown once the last boss of the first page is beaten
            pageBox = null;
            if (!HolidayPage && (HiddenPage || MainCount < Levels.StoryCount && save.unlocked >= MainCount))
            {
                bool can = HiddenPage || HiddenOpen;
                pageBox = Look.Piece(can ? "ui_button_green" : "ui_button_grey", hud.Canvas, new Vector2(.5f, .5f), new Vector2(760, -330), new Vector2(330, 110));
                screenObjects.Add(pageBox.gameObject);
                var pt = hud.Label(30, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), Vector2.zero, new Vector2(320, 100), pageBox.transform, new Vector2(.5f, .5f));
                pt.text = Rtl.V(HiddenPage ? "חזרה למפת המסע" : HiddenOpen ? "לארץ הצבעים!" : $"עולם נסתר\nחסרים {MainStarsMissing} כוכבים");
                pt.color = can ? Color.white : new Color(.92f, .93f, .96f);
            }
            Line(TouchUi.Available ? "הקשה על שלב בוחרת אותו, הקשה נוספת משחקת    כפתור חזור - תפריט" : "רווח - משחקים    Esc - תפריט", 34, -470, new Color(.9f, .95f, 1));
            PaintMap();
            MapTick(0);
        }

        void PaintMap()
        {
            var d = Levels.All[mapCursor];
            if (trialBox != null)
            {
                bool open = TrialOpen(mapCursor); int t = save.trialTime[mapCursor];
                Look.Set(trialBox, open ? "ui_button_blue" : "ui_button_grey", 110);
                string key = TouchUi.Available ? "" : "  (T)";
                trialText.text = Rtl.V("מרוץ נגד השעון" + key + "\n" + (!open ? (d.boss ? "לא בשלב בוס" : d.Bonus ? "לא בשלב בונוס" : "מסיימים את השלב קודם") : t > 0 ? "שיא " + Hud.TimeText(t / 10f) : "עוד אין שיא"));
                trialText.color = open ? Color.white : new Color(.92f, .93f, .96f);
            }
            mapInfo.text = Rtl.V($"{d.Code}: {d.name}");
            var miss = new List<string>();
            for (int k = 0; k < 3; k++) if ((save.stars[mapCursor] >> k & 1) == 0) miss.Add((k + 1).ToString());
            int total = SecretTotal(mapCursor), got = Mathf.Min(total, Bits(save.found[mapCursor]));
            string stars = miss.Count == 0 ? "כל הכוכבים נמצאו" : "חסרים כוכבים: " + string.Join(", ", miss);
            string secrets = total == 0 ? "" : got == total ? "    כל הסודות נמצאו" : $"    סודות: {got}/{total}";
            mapMissing.text = Rtl.V(stars + secrets);
            if (d.Holiday && !HolidayOpen(mapCursor)) mapMissing.text = Rtl.V("השלב נפתח " + Holidays.All[d.holiday].when + ", ואז נשאר פתוח");
            mapMissing.color = miss.Count == 0 && got == total ? new Color(1, .9f, .4f) : new Color(.9f, .95f, 1);
            int all = 0;
            for (int i = pageFirst; i <= pageEnd; i++) all += Bits(save.stars[i]);
            mapStats.text = Rtl.V($"כוכבים: {all}/{(pageEnd - pageFirst + 1) * 3}    שיא בשלב: {save.best[mapCursor]}" + (save.bestTime[mapCursor] > 0 ? "    זמן שיא: " + Hud.TimeText(save.bestTime[mapCursor] / 10f) : "") + $"    ניקוד: {run.score}    חיים: {run.lives}" + (Easy ? "    קושי: קל" : ""));
        }

        /// The hero walks toward the chosen stop, and the path lights up as far as it is open.
        void MapTick(float dt)
        {
            if (mapHero == null || nodeAt == null) return;
            float open = nodeAt[MapLast];
            if (mapWait > 0) mapWait -= dt;
            else if (mapReveal < open) mapReveal = Mathf.Min(open, mapReveal + MapReveal * dt);
            float target = nodeAt[PathStop(mapCursor)];
            bool walking = mapWait <= 0 && Mathf.Abs(mapAt - target) > .5f;
            int dir = 0;
            if (walking)
            {
                float next = Mathf.MoveTowards(mapAt, target > mapAt ? Mathf.Min(target, mapReveal) : target, MapWalk * dt);   // never past the lit path
                dir = next < mapAt ? 1 : -1;      // forward is to the left
                mapAt = next;
                mapStep += dt;
                if (Mathf.Abs(mapAt - target) <= .5f) { mapAt = target; Sound.Play("select", .4f); }
            }
            else mapStep = 0;

            for (int i = 0; i < mapDots.Count; i++)
                mapDots[i].dot.color = mapDots[i].at <= mapReveal ? Color.white : new Color(.4f, .4f, .46f, .75f);
            for (int i = 0; i < mapNodes.Count; i++)
            {
                var (icon, glow, level) = mapNodes[i];
                bool open2 = level <= MapLast && nodeAt[level] <= mapReveal + 1;
                bool done = level < save.unlocked;
                var ld = Levels.All[level];
                bool shut = ld.Holiday ? !HolidayOpen(level) : !open2;
                string want = shut ? "ui_node_locked" : ld.boss ? "ui_node_boss" : "ui_node";
                var sprite = Art.Center(want);
                if (icon.sprite != sprite)
                {
                    if (dt > 0 && want != "ui_node_locked" && icon.sprite == Art.Center("ui_node_locked")) { mapPop[i] = .35f; Sound.Play("magic", .6f); }
                    icon.sprite = sprite;
                }
                mapPop[i] = Mathf.Max(0, mapPop[i] - dt);
                icon.rectTransform.localScale = Vector3.one * (1 + Mathf.Sin(mapPop[i] / .35f * Mathf.PI) * .35f);
                mapFlags[i].enabled = done && open2 && !ld.Holiday;
                if (mapSigns[i] != null) mapSigns[i].enabled = !shut;
                // The chosen stop: the ring glows and breathes
                glow.enabled = level == mapCursor;
                float beat = Mathf.Sin(Time.unscaledTime * 4);
                glow.color = new Color(1, 1, 1, .75f + .25f * beat);
                glow.rectTransform.localScale = Vector3.one * (1 + .06f * beat);
            }
            if (holidayBadge != null) holidayBadge.rectTransform.localScale = Vector3.one * (1 + .12f * Mathf.Sin(Time.unscaledTime * 5));
            foreach (var (icon, glow, level) in bonusNodes)
            {
                glow.enabled = level == mapCursor;
                float beat = Mathf.Sin(Time.unscaledTime * 4);
                glow.color = new Color(1, 1, 1, .75f + .25f * beat);
                glow.rectTransform.localScale = Vector3.one * (1 + .06f * beat);
            }

            // Feet on the path between stops, standing on top of the block at a stop
            float near = float.MaxValue;
            for (int i = pageFirst; i <= pageEnd; i++) near = Mathf.Min(near, Mathf.Abs(mapAt - nodeAt[i]));
            float lift = Mathf.Lerp(110, 52, Mathf.SmoothStep(0, 1, (near - 30) / 50));
            var at = PathPoint(mapAt) + new Vector2(0, lift);
            char form = run.power == 3 ? 'f' : run.power == 2 ? 'p' : run.power == 1 ? 'b' : 's';
            string pose = walking ? ((int)(mapStep * 8) % 2 == 0 ? "walk1" : "walk2") : "stand";
            mapHero.sprite = Art.Center(Outfit.HeroSprite(form, pose));
            Outfit.Place(mapHat, mapHero, form, pose);
            if (dir != 0) mapHero.rectTransform.localScale = new Vector3(dir > 0 ? -1 : 1, 1, 1);
            mapHero.rectTransform.anchoredPosition = at + new Vector2(0, walking ? Mathf.Abs(Mathf.Sin(mapStep * 12)) * 6 : 0);

            if (!walking && mapWait <= 0 && mapEnter && Mathf.Abs(mapAt - target) <= .5f) { mapEnter = false; Enter(mapCursor); }
        }

        // For the self test: the map as it opens after a level, and the clock and buttons driven by hand
        public void MapTestFinished(int level) { save.unlocked = Mathf.Max(save.unlocked, level + 1); mapCursor = level + 1; mapFrom = level; ShowMap(); }
        public void MapTestTick(float seconds, int x = 0, bool ok = false)
        {
            MapInput((x, 0, ok, false));
            for (float t = 0; t < seconds && screen == Screen.Map; t += 1 / 60f) MapTick(1 / 60f);
        }
        public static float NodeX(int level) => Layout(level, MainCount).x;
        public static Vector2 NodePos(int level) => Layout(level, MainCount);

        /// Up from a stop to its bonus level, down back to the path.
        void MapBonus(int dy)
        {
            if (dy > 0 && !Levels.All[mapCursor].Bonus)
            {
                int b = Levels.BonusOf(mapCursor);
                if (b < 0 || !BonusOpen(b)) return;
                mapCursor = b;
            }
            else if (dy < 0 && Levels.All[mapCursor].Bonus) mapCursor = Levels.ParentOf(mapCursor);
            else return;
            mapEnter = false; Sound.Play("select", .5f); PaintMap();
        }
        public void MapBonusForTest(int dy) => MapBonus(dy);

        void MapChoose(int to)
        {
            // Past either end of a page: over to the other page, when it is open
            if (to > pageEnd && !HiddenPage && HiddenOpen) { MapPage(); return; }
            if (to < pageFirst && HiddenPage) { MapPage(); return; }
            to = Mathf.Clamp(to, pageFirst, MapLast);
            if (to == mapCursor) return;
            mapCursor = to; mapEnter = false; mapWait = 0;
            Sound.Play("select", .5f); PaintMap();
        }

        /// Plays the chosen level, or, if the hero is still on the way, as soon as the hero gets there.
        /// The time trial of the chosen level, once the hero stands on it.
        void MapTrial()
        {
            if (!TrialOpen(mapCursor)) { Sound.Play("bump", .5f); return; }
            if (!MapWalking && mapWait <= 0) EnterTrial(mapCursor);
        }
        public void MapTrialForTest() => MapTrial();

        void MapGo()
        {
            if (Levels.All[mapCursor].Holiday && !HolidayOpen(mapCursor)) { Sound.Play("bump", .5f); return; }
            if (!MapWalking && mapWait <= 0) Enter(mapCursor);
            else { mapEnter = true; mapWait = 0; }
        }

        // ---- v2.9: the holiday page, and its badge when a holiday is today ----
        Image holidayBox, holidayBadge;
        int beforeHolidays = -1;
        public bool HolidayOpen(int level) => Levels.All[level].Holiday && (save.holidays >> Levels.All[level].holiday & 1) != 0;
        public bool HolidayBadgeShown => holidayBadge != null && holidayBadge.gameObject.activeSelf;
        public bool OnHolidayPage => HolidayPage;

        /// Today's holiday opens its level, for good.
        public void RefreshHolidays()
        {
            int c = Holidays.Current;
            if (c >= 0 && (save.holidays >> c & 1) == 0) { save.holidays |= 1 << c; save.Write(); }
        }

        void BuildHolidayBox()
        {
            holidayBox = holidayBadge = null;
            if (Levels.HolidayFirst < 0) return;
            int today = Holidays.Current;
            holidayBox = Look.Piece("ui_button_green", hud.Canvas, new Vector2(.5f, .5f), new Vector2(760, 420), new Vector2(330, 110));
            screenObjects.Add(holidayBox.gameObject);
            var t = hud.Label(30, TextAnchor.MiddleCenter, new Vector2(.5f, .5f), Vector2.zero, new Vector2(320, 100), holidayBox.transform, new Vector2(.5f, .5f));
            t.text = Rtl.V(HolidayPage ? "חזרה למפת המסע" : "שלבי החגים" + (TouchUi.Available ? "" : "  (H)") + (today >= 0 ? "\n" + Holidays.All[today].name + " עכשיו!" : ""));
            t.color = Color.white;
            if (today < 0 || HolidayPage) return;
            // The badge: the holiday's picture on the corner of the box, pulsing
            holidayBadge = hud.Picture(Holidays.All[today].icon, new Vector2(.5f, .5f), new Vector2(600, 450), new Vector2(84, 84));
            screenObjects.Add(holidayBadge.gameObject);
        }

        void MapHolidays()
        {
            if (Levels.HolidayFirst < 0) return;
            Sound.Play("magic", .7f);
            if (HolidayPage) { mapCursor = beforeHolidays >= 0 ? beforeHolidays : Mathf.Min(save.unlocked, MainCount - 1); beforeHolidays = -1; }
            else { beforeHolidays = mapCursor; int c = Holidays.Current; mapCursor = c >= 0 ? Levels.HolidayLevel(c) : Levels.HolidayFirst; }
            mapFrom = -1; ShowMap();
        }
        public void MapHolidaysForTest() => MapHolidays();

        /// Over to the other page of the map.
        void MapPage()
        {
            if (!HiddenPage && !HiddenOpen) { Sound.Play("bump", .5f); return; }
            mapCursor = HiddenPage ? MainCount - 1 : MainCount; mapFrom = -1;
            Sound.Play("magic", .7f);
            ShowMap();
        }
        public void MapPageForTest() => MapPage();
        public int PageFirst => pageFirst;

        void MapTap(Vector2 at)
        {
            if (pageBox != null && RectTransformUtility.RectangleContainsScreenPoint(pageBox.rectTransform, at, null)) { MapPage(); return; }
            if (trialBox != null && RectTransformUtility.RectangleContainsScreenPoint(trialBox.rectTransform, at, null)) { MapTrial(); return; }
            if (holidayBox != null && RectTransformUtility.RectangleContainsScreenPoint(holidayBox.rectTransform, at, null)) { MapHolidays(); return; }
            if (shopBox != null && RectTransformUtility.RectangleContainsScreenPoint(shopBox.rectTransform, at, null)) { Sound.Play("select"); ShowShop(ShowMap); return; }
            var mid = new Vector2(UnityEngine.Screen.width, UnityEngine.Screen.height) / 2;
            float reach = Mathf.Min(115, (MapRight - MapLeft) / Mathf.Max(1, pageEnd - pageFirst) * .55f);
            foreach (var (icon, _, level) in bonusNodes)
            {
                if (!BonusOpen(level) || Vector2.Distance(at, mid + BonusNode(level) * hud.Scale) > 60 * hud.Scale) continue;
                if (level == mapCursor) MapGo(); else { mapCursor = level; mapEnter = false; Sound.Play("select", .5f); PaintMap(); }
                return;
            }
            for (int i = pageFirst; i <= MapLast; i++)
            {
                if (Vector2.Distance(at, mid + Node(i) * hud.Scale) > reach * hud.Scale) continue;
                if (i == mapCursor) MapGo(); else MapChoose(i);
                return;
            }
        }

        void MapInput((int x, int y, bool ok, bool back) m)
        {
            // Left moves forward, because the path runs right to left
            if (m.x != 0) MapChoose(PathStop(mapCursor) - m.x);
            if (m.y != 0) MapBonus(m.y);
            if (screen != Screen.Map) return;
            if (m.ok) MapGo();
            else if (GameInput.TrialPressed) MapTrial();
            else if (GameInput.HolidayPressed) MapHolidays();
            else if (GameInput.ShopPressed) { Sound.Play("select"); ShowShop(ShowMap); }
            else if (m.back) ShowTitle();
        }
    }
}
