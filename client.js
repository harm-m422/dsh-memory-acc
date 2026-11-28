// dsh-memory-acc — Client half.
//
// Three surfaces, all built from the same visual primitives:
//   · AccChip       — the three-state pill left of the composer (记忆 / ACC / 关闭)
//   · ResidentEntry — the「常驻聊天」row in the sidebar
//   · EnginePanel   — the「记忆 · ACC」section in Settings
//   · the engine gate — a two-engine dialog built straight onto document.body
//
// The rules this file follows:
//   1. The page carries values and buttons; explanations, paths and long notices
//      live in tooltips (Tip below). Nothing says «为了避免算力浪费…» in the layout.
//   2. Every hoverable thing answers the pointer: buttons darken and sink on press,
//      rows, pills and switches take a neutral translucent tint.
//   3. Background work reports outcomes, not mechanism («本周 2 次», «上次 3 天前»).
//   4. Copy follows the host language: MESSAGES.zh / MESSAGES.en, detected from
//      require("@deepseek-ai/dsh-client-locale") → ctx.get("locale")/ctx.locale →
//      navigator.language → English, and a locale subscription repaints the tree.
//
// Nothing here is allowed to blank the host: every action is caught, the render
// body is caught, and the dialog is built defensively out of plain DOM nodes.
window.__ModuleLoader__.load({
	id: "dsh-memory-acc",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		var inject = ["slots", "sessions", "uiWorkspace", "uiConversation"];
		var React = require("react");
		var h = React.createElement;

		var API = "/dsh-acc";
		var CHOICE_KEY = "dsh-acc.engine-choice";
		var GUIDE_KEY = "dsh-acc.resident-guided";
		// 视觉隐藏、但仍在 DOM 里的路径文本：剪贴板不可用时靠它选中路径。
		var PATH_ID = "dsh-acc-path-text";

		var DIM = "var(--dsw-alias-label-tertiary, #8a8a92)";
		var TEXT = "var(--dsw-alias-label-primary, #1a1a1a)";
		var BORDER = "var(--dsw-alias-border-l3, rgba(127,127,127,0.35))";
		var BG = "var(--dsw-alias-bg-layer-1, #fff)";
		var ACCENT = "var(--dsw-alias-state-business-primary, #4a7dff)";
		var OK = "var(--dsw-alias-state-success-primary, #1d8a4e)";
		var BAD = "var(--dsw-alias-state-error-primary, #c0392b)";
		var WARN = "var(--dsw-alias-state-warning-primary, #b36b00)";
		var MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

		// 面板拿到的客户端 ctx：apply 时记下来，目录选择器与 locale 服务都从这里取。
		var PLUGIN_CTX = null;

		// ── 文案 ────────────────────────────────────────────────────────────────
		// 所有可见文字只从这里取：中文按原来的语气，英文按宿主界面的语气写。
		// 版面上只留值；一段话说不清的，全部进 tooltip（tip* / gate*）。
		var MESSAGES = {
			zh: {
				title: "记忆引擎",
				sectionLabel: "记忆 · ACC",
				loading: "读取中…",
				readFail: "读不到状态",
				errorTitle: "这个面板出了个错，但设置页没事",
				guideTitle: "要不要建一个「常驻聊天」？",
				valNoEngines: "没有已装载的引擎",

				secEngines: "引擎",
				secResident: "常驻聊天",
				secStorage: "存储",
				secModel: "记忆模型",
				secDream: "做梦",
				secArchive: "档案",

				lblFolder: "目录",
				lblSession: "会话",
				lblArchived: "已归档",
				lblEncryption: "加密",
				lblLocation: "备份目录",
				lblSource: "来源",
				lblWeek: "本周",
				lblLast: "上次",
				lblNext: "下次",
				lblLatest: "最近一场",
				lblPerWeek: "每周",
				lblSwitch: "开关",
				lblYou: "你",
				lblMe: "我",
				lblFacts: "二级记忆",

				valNotSet: "未设定",
				valCreatedOnEnter: "进入时创建",
				valEmpty: "（空）",
				valEncOn: "开启",
				valEncOff: "关闭",
				valOn: "开启",
				valNoKey: "缺密钥",
				valSourceManual: "手动 key",
				valSourceDefault: "harness 默认",
				valOff: "关着",
				valJustNow: "刚刚",
				valMinutesAgo: "{n} 分钟前",
				valHoursAgo: "{n} 小时前",
				valDaysAgo: "{n} 天前",
				valNever: "还没做过",
				valDoneThisWeek: "本周已完成（{n}/{m}）",
				valScheduled: "已排到 {time}",
				valPending: "本周内待定",
				valArchivedMany: "{n} 个会话",
				valArchivedOne: "{n} 个会话",
				valFactsMany: "{n} 条",
				valFactsOne: "{n} 条",
				valCarry: "+1",

				btnRecheck: "重新检测冲突",
				btnSetFolder: "设定目录",
				btnChangeFolder: "重新设定目录",
				btnEnterResident: "进入常驻",
				btnCopyPath: "复制路径",
				btnChooseBackup: "选择备份目录",
				btnEncOn: "开启加密",
				btnEncOff: "关闭加密",
				btnSaveKey: "保存 key",
				btnDreamNow: "现在做一次梦",
				btnStory: "看故事",
				btnStoryHide: "收起故事",
				btnLater: "暂不",
				btnChooseFolder: "选文件夹",

				keyPlaceholderSet: "已设置，留空不改",
				keyPlaceholderEmpty: "留空则用 harness 默认",

				noteRecheckedOk: "已重新检测：两个引擎都在",
				noteRecheckedNone: "已重新检测：没有冲突",
				noteDisabled: "已停用另一个引擎 · 重启后接管",
				noteDisableFail: "停用失败：{detail}",
				notePicking: "正在打开文件管理器…",
				noteCancelled: "已取消",
				noteNoDir: "没拿到目录",
				noteFail: "失败：{detail}",
				noteResidentOk: "设定完成",
				noteResidentPending: "工作区已建，进入时创建会话",
				noteBackupOk: "备份目录已设定",
				noteKeyEmpty: "先填一个 key",
				noteKeyOk: "key 已保存（覆盖 harness 默认）",
				noteEncOnOk: "已开启加密（需密钥才生效）",
				noteEncOffOk: "已关闭加密",
				noteDreamRunning: "正在做梦…",
				noteDreamDone: "做完了：{steps}",
				noteDreamFail: "没做成：{detail}",
				notePerWeekOk: "每周改成 {n} 次",
				noteDreamOnOk: "做梦已开启",
				noteDreamOffOk: "做梦已关掉",
				noteGuideLater: "以后可在「常驻聊天」里设定",
				noteSetFolderFirst: "先设定目录",
				noteNoResident: "还没设定常驻聊天",
				noteCopyOk: "路径已复制",
				noteCopySelected: "复制失败，已选中路径——按 Ctrl+C",
				noteCopyFail: "复制失败，请手动复制",
				noteCopyEmpty: "没有可复制的路径",

				badgeConflict: "冲突",

				tipEngines: "两个都装时，每轮对话要跑两条记忆链——重复计费，还会争同一个上下文。所以只留一个：另一个写进 profile 的 patch 停用（只加一行 disabled，注释不动），重启 harness 后生效。",
				tipConflict: "两个记忆引擎都是启用状态，需要二选一。",
				tipResident: "常驻聊天是一个独立工作区，只放一条对话，永远从侧边栏那个入口进。「设定目录」会新建工作区并开第一条会话，其余 ACC 自己建。",
				tipResidentSession: "会话 id 是点「进入常驻」时打开的那一条；没设定会在第一次进入时创建。",
				tipLocation: "备份就存在这个目录里；「复制路径」不会改动任何文件。",
				tipArchived: "已归档的会话数：每一条完整对话都在里面。归档根目录：{path}",
				tipEncryption: "开启后要用密钥加密；缺密钥时归档不加密，形同关闭。",
				tipSourceManual: "手动 key 只覆盖「记忆这一路」的模型，harness 自己的对话模型不受影响。",
				tipSourceDefault: "不填 key 就借用 harness 自己的模型（deepseek-official / deepseek-flash），不额外花钱。",
				tipDream: "做梦是后台整理：每周按次数自己找空闲时间做，不打断对话。上周一次没做会多欠一次（只欠一次，不滚雪球）。",
				tipDreamNext: "具体时间由后台排；显示「待定」就是本周还没排。",
				tipDreamCarry: "上周一次没做，本周多欠一次。",
				tipPerWeek: "每周做几次（1~7），后台按这个数排。",
				tipLatest: "最近一场梦的余味。点「看故事」展开全文。",
				tipFacts: "二级记忆每轮注入最近 6 条；这里是长期存量。",
				tipStory: "梦的全文，存在归档目录里。",
				tipCopyPath: "复制完整路径到剪贴板。",
				tipGuide: "它会是一个独立的工作区，只放一条对话，永远从侧边栏那个入口进。选个文件夹就行，其余的 ACC 自己建。",
				tipKeyInput: "填了 key 就只覆盖记忆这一路的模型；留空用 harness 默认。",
				tipStorage: "归档是每一场对话的原文，备份是它的副本，两者都在这台机器上。路径不铺在版面上：悬停对应那一行看完整路径。",
				tipModel: "记忆用哪个模型：默认借 harness 自己的；填了 key 就只覆盖记忆这一路。",
				storyTitle: "《{title}》",

				gateTitle: "两个记忆引擎都装着，留哪个？",
				gateWhy: "为了避免算力浪费，只允许装载一个：两个都跑的话，每轮对话要跑两条记忆链——重复计费，还会争同一个上下文。选一个留下，另一个写进 profile 的 patch 停用（只加一行 disabled，注释不动），重启 harness 后生效。",
				gateNameOther: "标准版",
				gateNameAcc: "ACC 完整版",
				gateTipOther: "更适合工作：按作用域切片，只留结论，上下文干净、每轮开销小。",
				gateTipAcc: "更适合聊天：保存每一次完整对话与图片，记得住前因后果，能回头翻。默认借用 harness 自己的模型，不用填 key。",
				gateKeepOther: "保留标准版",
				gateKeepAcc: "保留 ACC",
				gateDisabling: "正在停用 {target}…",
				gateDone: "已停用 {target} · 重启后只剩 {label}",
				gateFail: "停用失败：{detail}",

				chipMemory: "记忆",
				chipAcc: "ACC",
				chipOff: "关闭",
				chipTip: "记忆引擎：{label}。点击切换。",
				chipYieldedConflict: "ACC 未生效 · 点此接管",
				chipYieldedIdle: "ACC 未生效 · 重启 harness",
				chipYieldedConflictTip: "两个记忆引擎同时装着，本引擎已让位（工具与上下文注入均已停用）。点一下停用另一个引擎，重启 harness 后 ACC 接管——插件只在加载时注册工具，这一步插件自己改不了。",
				chipYieldedIdleTip: "另一个引擎已经停用了，但 ACC 的工具是在加载时注册的，这一轮没有注册。重启 harness 后生效。",
				chipTakingOver: "正在接管…",

				residentName: "常驻聊天",
				residentOn: "已启用",
				residentOff: "未设置",
				residentLoading: "读取中",
				residentTipOn: "打开常驻聊天",
				residentTipOff: "还没设定：设置 → 记忆 · ACC"
			},
			en: {
				title: "Memory engine",
				sectionLabel: "Memory · ACC",
				loading: "Loading…",
				readFail: "Couldn't read the status",
				errorTitle: "This panel hit an error — the settings page is fine",
				guideTitle: "Set up a resident chat?",
				valNoEngines: "No engine installed",

				secEngines: "Engines",
				secResident: "Resident chat",
				secStorage: "Storage",
				secModel: "Memory model",
				secDream: "Dreams",
				secArchive: "Archive",

				lblFolder: "Folder",
				lblSession: "Session",
				lblArchived: "Archived",
				lblEncryption: "Encryption",
				lblLocation: "Backup folder",
				lblSource: "Source",
				lblWeek: "This week",
				lblLast: "Last",
				lblNext: "Next",
				lblLatest: "Latest",
				lblPerWeek: "Per week",
				lblSwitch: "Dreams",
				lblYou: "You",
				lblMe: "Me",
				lblFacts: "Level-2 facts",

				valNotSet: "not set",
				valCreatedOnEnter: "on first entry",
				valEmpty: "(empty)",
				valEncOn: "On",
				valEncOff: "Off",
				valOn: "On",
				valNoKey: "no key",
				valSourceManual: "manual key",
				valSourceDefault: "harness default",
				valOff: "off",
				valJustNow: "just now",
				valMinutesAgo: "{n}m ago",
				valHoursAgo: "{n}h ago",
				valDaysAgo: "{n}d ago",
				valNever: "never",
				valDoneThisWeek: "done this week ({n}/{m})",
				valScheduled: "scheduled for {time}",
				valPending: "pending this week",
				valArchivedMany: "{n} sessions",
				valArchivedOne: "{n} session",
				valFactsMany: "{n} facts",
				valFactsOne: "{n} fact",
				valCarry: "+1",

				btnRecheck: "Re-check",
				btnSetFolder: "Set folder",
				btnChangeFolder: "Change folder",
				btnEnterResident: "Open resident",
				btnCopyPath: "Copy path",
				btnChooseBackup: "Choose backup folder",
				btnEncOn: "Turn on",
				btnEncOff: "Turn off",
				btnSaveKey: "Save key",
				btnDreamNow: "Dream now",
				btnStory: "Read story",
				btnStoryHide: "Hide story",
				btnLater: "Not now",
				btnChooseFolder: "Choose folder",

				keyPlaceholderSet: "already set — blank keeps it",
				keyPlaceholderEmpty: "blank = harness default",

				noteRecheckedOk: "Re-checked: both engines are on",
				noteRecheckedNone: "Re-checked: no conflict",
				noteDisabled: "Other engine disabled · takes over after a restart",
				noteDisableFail: "Couldn't disable it: {detail}",
				notePicking: "Opening the file picker…",
				noteCancelled: "Cancelled",
				noteNoDir: "No folder came back",
				noteFail: "Failed: {detail}",
				noteResidentOk: "Folder set",
				noteResidentPending: "Workspace created — the session opens on entry",
				noteBackupOk: "Backup folder set",
				noteKeyEmpty: "Enter a key first",
				noteKeyOk: "Key saved (overrides the harness default)",
				noteEncOnOk: "Encryption on (needs a key to take effect)",
				noteEncOffOk: "Encryption off",
				noteDreamRunning: "Dreaming…",
				noteDreamDone: "Done: {steps}",
				noteDreamFail: "Didn't work: {detail}",
				notePerWeekOk: "Now {n} per week",
				noteDreamOnOk: "Dreams on",
				noteDreamOffOk: "Dreams off",
				noteGuideLater: "You can set it later under Resident chat",
				noteSetFolderFirst: "Set a folder first",
				noteNoResident: "No resident chat is set up yet",
				noteCopyOk: "Path copied",
				noteCopySelected: "Copy failed — the path is selected; press Ctrl+C",
				noteCopyFail: "Copy failed — copy it manually",
				noteCopyEmpty: "No path to copy",

				badgeConflict: "conflict",

				tipEngines: "Two engines in one profile means two memory chains per turn — double the billing and a fight over the same context. Keep one: the other is written into the profile patch as disabled (one line added, comments untouched) and takes effect after the harness restarts.",
				tipConflict: "Both memory engines are enabled — pick one.",
				tipResident: "Resident chat is its own workspace with a single conversation, always opened from that sidebar entry. “Set folder” creates the workspace and its first session; ACC builds the rest.",
				tipResidentSession: "The session id is the one “Open resident” opens; if it is unset, it is created on first entry.",
				tipLocation: "Backups live in this folder; “Copy path” changes nothing on disk.",
				tipArchived: "Number of archived conversations — every complete exchange is in there. Archive root: {path}",
				tipEncryption: "Turning it on needs a key; without one, archives are not encrypted — effectively off.",
				tipSourceManual: "A manual key only overrides the model used for memory; the harness's own chat model is untouched.",
				tipSourceDefault: "With no key, ACC borrows the harness's own model (deepseek-official / deepseek-flash) at no extra cost.",
				tipDream: "Dreaming is background housekeeping: it finds idle time a few times a week and never interrupts a conversation. Missing a whole week adds one owed dream — only ever one.",
				tipDreamNext: "The backend picks the moment; “pending” means this week has not been scheduled yet.",
				tipDreamCarry: "Nothing happened last week, so this week owes one more.",
				tipPerWeek: "Dreams per week (1–7); the backend schedules against this number.",
				tipLatest: "The aftertaste of the latest dream. “Read story” expands the full text.",
				tipFacts: "The newest 6 level-2 facts ride along in every turn; this is the long-term stock.",
				tipStory: "The dream's full text, stored in the archive folder.",
				tipCopyPath: "Copy the full path to the clipboard.",
				tipGuide: "It will be its own workspace with a single conversation, always opened from that sidebar entry. Pick a folder — ACC builds the rest.",
				tipKeyInput: "A key only overrides the model used for memory; blank uses the harness default.",
				tipStorage: "The archive holds every conversation verbatim and the backup is its copy — both on this machine. Paths are not spelled out here: hover a row to see the full one.",
				tipModel: "Which model memory uses: the harness default by default; a key overrides just this path.",
				storyTitle: "“{title}”",

				gateTitle: "Two memory engines are installed — which one stays?",
				gateWhy: "To avoid burning compute, only one is allowed: two would run two memory chains per turn — double the billing and a fight over the same context. Keep one and the other is written into the profile patch as disabled (one line added, comments untouched); it takes effect after the harness restarts.",
				gateNameOther: "Standard",
				gateNameAcc: "ACC full",
				gateTipOther: "Better for work: slices by scope, keeps conclusions only — clean context, small per-turn cost.",
				gateTipAcc: "Better for chatting: keeps every complete conversation and image, remembers what led here, can be browsed later. Borrows the harness's own model by default, no key needed.",
				gateKeepOther: "Keep standard",
				gateKeepAcc: "Keep ACC",
				gateDisabling: "Disabling {target}…",
				gateDone: "Disabled {target} · only {label} remains after a restart",
				gateFail: "Couldn't disable it: {detail}",

				chipMemory: "Memory",
				chipAcc: "ACC",
				chipOff: "Off",
				chipTip: "Memory engine: {label}. Click to switch.",
				chipYieldedConflict: "ACC idle · click to take over",
				chipYieldedIdle: "ACC idle · restart the harness",
				chipYieldedConflictTip: "Both memory engines are installed, so this one stepped aside (tools and context injection are both off). Click to disable the other engine; ACC takes over after the harness restarts — a plugin registers its tools at load time and cannot patch that in by itself.",
				chipYieldedIdleTip: "The other engine is already disabled, but ACC's tools are registered at load time, so this run has none. Restart the harness.",
				chipTakingOver: "Taking over…",

				residentName: "Resident chat",
				residentOn: "active",
				residentOff: "not set",
				residentLoading: "loading",
				residentTipOn: "Open resident chat",
				residentTipOff: "Not set yet: Settings → Memory · ACC"
			}
		};

		// facet 名：宿主的 FACET_LABEL 只有中文，英文界面必须自己有一份，
		// 否则英文面板里会冒出「性格 3」。未知 facet 回落到服务端给的标签。
		var FACET_LABELS = {
			zh: { temper: "性格", mouth: "口吻", affinity: "好感", habits: "习惯", likes: "喜欢的物品", manner: "习惯的作风", style: "风格", ability: "能力" },
			en: { temper: "Temper", mouth: "Mouth", affinity: "Affinity", habits: "Habits", likes: "Likes", manner: "Manner", style: "Style", ability: "Ability" }
		};
		function facetLabel(facet, fallback) {
			var dict = FACET_LABELS[lang()] !== undefined ? FACET_LABELS[lang()] : FACET_LABELS.en;
			if (typeof dict[facet] === "string") return dict[facet];
			return str(fallback).length > 0 ? str(fallback) : str(facet);
		}

		// ── 语言检测 ────────────────────────────────────────────────────────────
		// 第一优先：宿主的 locale 包（模块级或 ctx 服务上的 getLocale()）。
		// 拿不到才退回浏览器语言，最后英文。
		var LOCALE_MODULE = null;
		try {
			var loadedLocaleModule = require("@deepseek-ai/dsh-client-locale");
			if (loadedLocaleModule !== null && (typeof loadedLocaleModule === "object" || typeof loadedLocaleModule === "function")) {
				LOCALE_MODULE = loadedLocaleModule;
			}
		} catch (e) { /* 没装 / 还没到货 → 往下退 */ }

		var LOCALE_SERVICE = null;
		var activeLocaleId = "";

		function str(value) {
			if (value === null || value === undefined) return "";
			try { return String(value); } catch (e) { return ""; }
		}
		function num(value) {
			if (typeof value === "number") return Number.isFinite(value) ? value : null;
			if (typeof value === "string" && value.trim().length > 0) {
				var parsed = Number(value);
				return Number.isFinite(parsed) ? parsed : null;
			}
			return null;
		}
		function asArray(value) {
			return Array.isArray(value) ? value : [];
		}

		function snapshotId(target) {
			try {
				if (target === null || target === undefined) return "";
				var read = null;
				if (typeof target.getLocale === "function") read = target.getLocale;
				else if (typeof target.getSnapshot === "function") read = target.getSnapshot;
				if (read === null) return "";
				var snapshot = read.call(target);
				if (typeof snapshot === "string") return snapshot;
				if (snapshot !== null && typeof snapshot === "object") {
					var active = str(snapshot.active);
					if (active.length > 0) return active;
					var id = str(snapshot.id);
					if (id.length > 0) return id;
				}
			} catch (e) { /* 读不到就当没有 */ }
			return "";
		}
		function moduleLocaleId() {
			if (LOCALE_MODULE === null) return "";
			var id = snapshotId(LOCALE_MODULE);
			if (id.length > 0) return id;
			id = snapshotId(LOCALE_MODULE.default);
			if (id.length > 0) return id;
			return snapshotId(LOCALE_MODULE.locale);
		}
		function localeService() {
			if (LOCALE_SERVICE !== null) return LOCALE_SERVICE;
			if (PLUGIN_CTX === null) return null;
			try {
				if (typeof PLUGIN_CTX.get === "function") {
					var viaGet = PLUGIN_CTX.get("locale");
					if (viaGet !== null && viaGet !== undefined) { LOCALE_SERVICE = viaGet; return viaGet; }
				}
			} catch (e) { /* 未声明的服务读不到 */ }
			try {
				var direct = PLUGIN_CTX.locale;
				if (direct !== null && direct !== undefined) { LOCALE_SERVICE = direct; return direct; }
			} catch (e2) { /* 同上 */ }
			return null;
		}
		function contextLocaleId() {
			var service = localeService();
			if (service === null) return "";
			return snapshotId(service);
		}
		function browserLocaleId() {
			try {
				var nav = typeof navigator !== "undefined" ? navigator : null;
				if (nav === null || nav === undefined) return "";
				var language = str(nav.language);
				if (language.length > 0) return language;
				var languages = Array.isArray(nav.languages) ? nav.languages : [];
				for (var index = 0; index < languages.length; index++) {
					var one = str(languages[index]);
					if (one.length > 0) return one;
				}
			} catch (e) { /* 没有 navigator */ }
			return "";
		}
		function detectLocaleId() {
			var id = moduleLocaleId();
			if (id.length > 0) return id;
			id = contextLocaleId();
			if (id.length > 0) return id;
			id = browserLocaleId();
			return id.length > 0 ? id : "en";
		}
		function refreshLocale() {
			try {
				var id = detectLocaleId();
				if (id.length > 0) activeLocaleId = id;
			} catch (e) { /* 检测失败就继续用上一次的 */ }
		}
		function lang() {
			if (activeLocaleId.length === 0) refreshLocale();
			return /^zh/i.test(activeLocaleId) ? "zh" : "en";
		}
		function t(key, vars) {
			var dict = MESSAGES[lang()] !== undefined ? MESSAGES[lang()] : MESSAGES.en;
			var text = dict[key];
			if (typeof text !== "string") text = MESSAGES.en[key];
			if (typeof text !== "string") text = key;
			if (vars === null || vars === undefined) return text;
			for (var name in vars) {
				if (!Object.prototype.hasOwnProperty.call(vars, name)) continue;
				text = text.split("{" + name + "}").join(str(vars[name]));
			}
			return text;
		}
		// 宿主语言变了就重画：优先用 locale 服务的 subscribe，模块级有这个能力也接上。
		function subscribeLocale(listener) {
			var service = localeService();
			if (service !== null) {
				try {
					if (typeof service.subscribe === "function") {
						var off = service.subscribe(function () {
							try { refreshLocale(); listener(); } catch (e) { /* 订阅回调不能炸 */ }
						});
						if (typeof off === "function") return off;
					}
				} catch (e) { /* 退到模块级 */ }
			}
			if (LOCALE_MODULE !== null) {
				var seen = [];
				var candidates = [LOCALE_MODULE, LOCALE_MODULE.default, LOCALE_MODULE.locale];
				for (var index = 0; index < candidates.length; index++) {
					var one = candidates[index];
					if (one === null || one === undefined || seen.indexOf(one) >= 0) continue;
					seen.push(one);
					try {
						if (typeof one.subscribe === "function") {
							var undo = one.subscribe(function () {
								try { refreshLocale(); listener(); } catch (e) { /* 同上 */ }
							});
							if (typeof undo === "function") return undo;
						}
					} catch (e2) { /* 试下一个 */ }
				}
			}
			return null;
		}
		// 语言切换时把组件重画一次；零成本，没有订阅源时也只是多一个状态位。
		function useLocaleTick() {
			var setTick = React.useState(0)[1];
			React.useEffect(function () {
				var off = null;
				try {
					off = subscribeLocale(function () {
						try {
							refreshLocale();
							setTick(function (value) { return (num(value) === null ? 0 : num(value)) + 1; });
						} catch (e) { /* 重画失败不影响 */ }
					});
				} catch (e2) { off = null; }
				return function () { try { if (typeof off === "function") off(); } catch (e3) { /* 退订失败不算事 */ } };
			}, []);
			return setTick;
		}

		// ── 小工具 ──────────────────────────────────────────────────────────────
		function basename(pathText) {
			var text = str(pathText);
			if (text.length === 0) return "";
			var parts = text.replace(/[\\/]+$/, "").split(/[\\/]/);
			return parts.length > 0 ? parts[parts.length - 1] : text;
		}
		function clockOf(stamp) {
			var date = new Date(stamp);
			if (isNaN(date.getTime())) return "";
			var today = new Date();
			var sameDay = date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate();
			var hm = String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
			if (sameDay) return hm;
			return (date.getMonth() + 1) + "-" + date.getDate() + " " + hm;
		}
		function shortStamp(stamp) {
			var text = str(stamp);
			if (text.length === 0) return "";
			return text.slice(0, 16).replace("T", " ");
		}
		// 「上次」只报结果，不解释过程：「3 天前」比一串时间戳有用得多。
		function agoText(stamp) {
			var text = str(stamp);
			if (text.length === 0) return "";
			var then = new Date(text);
			var ms = then.getTime();
			if (isNaN(ms)) return shortStamp(text);
			var diff = Date.now() - ms;
			if (diff < 0) return shortStamp(text);
			var minutes = Math.floor(diff / 60000);
			if (minutes < 1) return t("valJustNow");
			if (minutes < 60) return t("valMinutesAgo", { n: String(minutes) });
			var hours = Math.floor(minutes / 60);
			if (hours < 24) return t("valHoursAgo", { n: String(hours) });
			var days = Math.floor(hours / 24);
			if (days < 30) return t("valDaysAgo", { n: String(days) });
			return shortStamp(text);
		}
		function errorDetail(error) {
			try { return str((error && error.message) || error).slice(0, 120); } catch (e) { return ""; }
		}
		function clearChoice() {
			try { window.localStorage.removeItem(CHOICE_KEY); } catch (e) { /* private */ }
		}
		function writeChoice(value) {
			try { window.localStorage.setItem(CHOICE_KEY, value); } catch (e) { /* private mode */ }
		}

		// ── 视觉原语 ────────────────────────────────────────────────────────────
		// 悬停气泡：挂到 body 上，零 hook（不用 useState）。所有 CSS 值都带单位——
		// 用 node.style[key] 直接赋值时纯数字会被浏览器当非法值丢掉。
		var TIP_STYLE = {
			position: "fixed", zIndex: "2147483000", padding: "5px 7px", borderRadius: "6px",
			fontSize: "10px", lineHeight: "1.5", whiteSpace: "pre-wrap",
			background: "rgba(28,28,30,0.96)", color: "#f2f2f2",
			border: "1px solid rgba(255,255,255,0.12)",
			boxShadow: "0 6px 18px rgba(0,0,0,0.30)", pointerEvents: "none",
			maxWidth: "260px"
		};
		function showBubble(rect, text) {
			var winWidth = (typeof window !== "undefined" && window.innerWidth) || 800;
			var winHeight = (typeof window !== "undefined" && window.innerHeight) || 600;
			// 全局只留一个气泡：两个 tooltip 挨在一起时，先清掉旧的，
			// 否则上层盖住下层、下层还关不掉。
			try {
				var stale = typeof document.querySelectorAll === "function" ? document.querySelectorAll("[data-tip-bubble]") : [];
				for (var staleIndex = 0; staleIndex < stale.length; staleIndex += 1) {
					if (stale[staleIndex].parentNode) stale[staleIndex].parentNode.removeChild(stale[staleIndex]);
				}
			} catch (e) { /* 桩里没有 querySelectorAll 就跳过 */ }
			var node = document.createElement("div");
			node.setAttribute("data-tip-bubble", "1");
			node.textContent = text;
			var width = Math.min(260, Math.max(150, winWidth - 32));
			var left = Math.max(8, Math.min(rect.left, winWidth - width - 8));
			var top = rect.bottom + 6;
			if (top + 96 > winHeight) top = Math.max(8, rect.top - 72);
			for (var key in TIP_STYLE) node.style[key] = TIP_STYLE[key];
			node.style.left = left + "px";
			node.style.top = top + "px";
			node.style.width = width + "px";
			document.body.appendChild(node);
			return node;
		}
		// React 侧：悬停/聚焦立刻出气泡，并给目标一层中性半透明底色
		// （白底上变深、黑底上变浅，一个值满足两套主题）。
		function Tip(props) {
			var textOf = props !== null && typeof props === "object" ? props.text : "";
			function show(event) {
				try {
					var node = event.currentTarget;
					var text = typeof textOf === "function" ? str(textOf()) : str(textOf);
					if (text.length === 0) return;
					node.style.background = "rgba(127,127,127,0.18)";
					node.__tip = showBubble(node.getBoundingClientRect(), text);
				} catch (e) { /* 画不出气泡不影响使用 */ }
			}
			function hide(event) {
				try {
					var node = event.currentTarget;
					node.style.background = "transparent";
					var bubble = node.__tip;
					if (bubble !== null && bubble !== undefined && bubble.parentNode) bubble.parentNode.removeChild(bubble);
					node.__tip = null;
				} catch (e) { /* 同上 */ }
			}
			return h("span", {
				"data-tip": typeof textOf === "function" ? "" : textOf,
				"aria-label": typeof textOf === "function" ? "" : textOf,
				tabIndex: 0,
				onMouseEnter: show,
				onMouseLeave: hide,
				onFocus: show,
				onBlur: hide,
				style: {
					position: "relative", display: "inline-flex", alignItems: "center",
					borderRadius: 6, padding: "2px 4px", margin: "-2px -4px",
					background: "transparent", transition: "background 120ms",
					cursor: "help", outline: "none"
				}
			}, props !== null && typeof props === "object" ? props.children : null);
		}
		// section 标题旁那个 ⓘ：版面上只有它，解释全在气泡里。
		function infoIcon(tipText) {
			return h(Tip, { key: "i", text: tipText },
				h("span", {
					style: {
						display: "inline-flex", alignItems: "center", justifyContent: "center",
						width: 15, height: 15, borderRadius: 8, border: "1px solid " + BORDER,
						fontSize: 10, lineHeight: 1, color: DIM, flex: "0 0 auto"
					}
				}, "i"));
		}
		function badge(textValue, color, tipText) {
			var node = h("span", {
				style: {
					display: "inline-block", fontSize: 10, lineHeight: "16px", padding: "0 6px",
					borderRadius: 6, color: color, border: "1px solid " + color,
					background: "rgba(127,127,127,0.08)", whiteSpace: "nowrap", flex: "0 0 auto"
				}
			}, textValue);
			if (tipText === undefined || tipText === null) return node;
			return h(Tip, { key: "b", text: tipText }, node);
		}

		// 按钮：hover 变底色，按下再深一档并轻微下沉；主按钮用 brightness，禁用态一概不响应。
		// 用中性半透明灰，浅色主题是加深、深色主题是变浅。
		function button(label, onClick, options) {
			var opts = options || {};
			var disabled = opts.disabled === true;
			var baseBg = opts.primary ? ACCENT : opts.active === true ? "rgba(74,125,255,0.18)" : "transparent";
			var style = {
				padding: "5px 12px",
				borderRadius: 8,
				border: "1px solid " + (opts.active === true ? ACCENT : BORDER),
				background: baseBg,
				color: opts.primary ? "#fff" : "inherit",
				cursor: disabled ? "not-allowed" : "pointer",
				opacity: disabled ? 0.45 : 1,
				fontSize: 12,
				lineHeight: "18px",
				transition: "background 120ms ease, filter 120ms ease, transform 60ms ease"
			};
			if (opts.danger === true) { style.color = BAD; style.borderColor = BAD; }
			function paint(target, state) {
				if (disabled) return;
				if (opts.primary === true) {
					target.style.filter = state === "active" ? "brightness(0.92)" : state === "hover" ? "brightness(1.12)" : "none";
					target.style.transform = state === "active" ? "translateY(1px)" : "none";
					return;
				}
				target.style.background = state === "active" ? "rgba(127,127,127,0.26)"
					: state === "hover" ? (opts.danger === true ? "rgba(217,74,74,0.12)" : "rgba(127,127,127,0.16)")
					: baseBg;
				target.style.transform = state === "active" ? "translateY(1px)" : "none";
			}
			return h("button", {
				type: "button",
				key: opts.key || label,
				disabled: disabled,
				title: opts.title || "",
				onClick: function (event) {
					try { if (!disabled && typeof onClick === "function") onClick(event); } catch (e) { /* 按钮不能把面板带下去 */ }
				},
				onMouseEnter: function (event) { try { paint(event.currentTarget, "hover"); } catch (e) { /* 反馈失败不影响点击 */ } },
				onMouseLeave: function (event) { try { paint(event.currentTarget, "idle"); } catch (e) { /* 同上 */ } },
				onMouseDown: function (event) { try { paint(event.currentTarget, "active"); } catch (e) { /* 同上 */ } },
				onMouseUp: function (event) { try { paint(event.currentTarget, "hover"); } catch (e) { /* 同上 */ } },
				style: style
			}, label);
		}
		// 行：静止时透明，悬停一层淡灰。所有 kv 行都走它。
		function row(children, options) {
			var opts = options || {};
			return h("div", {
				key: opts.key,
				onMouseEnter: function (event) { try { event.currentTarget.style.background = "rgba(127,127,127,0.14)"; } catch (e) { /* 反馈失败不影响 */ } },
				onMouseLeave: function (event) { try { event.currentTarget.style.background = "transparent"; } catch (e) { /* 同上 */ } },
				style: {
					display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap",
					padding: "6px 8px", borderRadius: 8, background: "transparent",
					transition: "background 120ms ease"
				}
			}, children);
		}
		// 开关：胶囊 + 滑点；悬停整行变底色，点一下切换。
		function toggleSwitch(on, onToggle, disabled) {
			var knobLeft = on ? 16 : 2;
			return h("button", {
				type: "button",
				role: "switch",
				"aria-checked": on === true,
				disabled: disabled === true,
				onClick: function () { try { if (disabled !== true && typeof onToggle === "function") onToggle(); } catch (e) { /* 同上 */ } },
				onMouseEnter: function (event) { try { if (disabled !== true) event.currentTarget.style.filter = "brightness(1.08)"; } catch (e) { /* 同上 */ } },
				onMouseLeave: function (event) { try { if (disabled !== true) event.currentTarget.style.filter = "none"; } catch (e) { /* 同上 */ } },
				onMouseDown: function (event) { try { if (disabled !== true) event.currentTarget.style.transform = "translateY(1px)"; } catch (e) { /* 同上 */ } },
				onMouseUp: function (event) { try { if (disabled !== true) event.currentTarget.style.transform = "none"; } catch (e) { /* 同上 */ } },
				style: {
					position: "relative", width: 34, height: 18, borderRadius: 999, padding: 0,
					border: "1px solid " + (on ? ACCENT : BORDER),
					background: on ? ACCENT : "rgba(127,127,127,0.22)",
					cursor: disabled === true ? "not-allowed" : "pointer",
					opacity: disabled === true ? 0.45 : 1,
					transition: "background 120ms ease, filter 120ms ease, transform 60ms ease",
					flex: "0 0 auto"
				}
			}, h("span", {
				style: {
					position: "absolute", top: 1, left: knobLeft, width: 14, height: 14,
					borderRadius: "50%", background: "#fff", transition: "left 120ms ease",
					boxShadow: "0 1px 3px rgba(0,0,0,0.28)"
				}
			}));
		}
		function sectionBlock(key, title, tipText, headerExtra, children) {
			return h("div", { key: key, style: { marginTop: 16 } },
				h("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 6, flexWrap: "wrap" } },
					h("span", { style: { fontSize: 13, fontWeight: 600, color: TEXT } }, title),
					tipText ? infoIcon(tipText) : null,
					headerExtra ? headerExtra : null),
				h("div", { style: { border: "1px solid " + BORDER, borderRadius: 10, padding: 6, background: BG } }, children));
		}
		// 标签 + 值（+ ⓘ / 按钮）：版面上就是这一行，解释都在 tip 里。
		function kv(key, label, value, options) {
			var opts = options || {};
			var kids = [
				h("span", { key: "l", style: { fontSize: 12, color: DIM, flex: "0 0 auto", minWidth: 64 } }, label),
				h("span", {
					key: "v",
					style: {
						fontSize: 12, flex: "1 1 160px", minWidth: 0, wordBreak: "break-all",
						fontFamily: opts.mono === true ? MONO : "inherit", color: opts.color || "inherit"
					}
				}, value)
			];
			if (opts.tip) kids.push(infoIcon(opts.tip));
			if (Array.isArray(opts.actions) && opts.actions.length > 0) {
				kids.push(h("div", { key: "a", style: { display: "flex", gap: 6, marginLeft: "auto", flex: "0 0 auto", alignItems: "center" } }, opts.actions));
			}
			return row(kids, { key: key });
		}
		function noteBar(note) {
			if (note === null || note === undefined || str(note.text).length === 0) return null;
			var color = note.kind === "error" ? BAD : note.kind === "ok" ? OK : DIM;
			return h("div", { key: "note", style: { fontSize: 11, color: color, marginTop: 6 } }, str(note.text));
		}
		function errorBlock(error) {
			return h("div", { style: { border: "1px solid " + BAD, borderRadius: 10, padding: "12px 14px", fontSize: 12, background: BG, color: TEXT } },
				h("div", { style: { fontWeight: 600, color: BAD } }, t("errorTitle")),
				h("div", { style: { fontSize: 11, color: DIM, marginTop: 6, fontFamily: MONO, lineHeight: 1.7, whiteSpace: "pre-wrap" } },
					str(error && (error.stack || error.message)) || str(error)));
		}

		// ── 二选一弹窗：建在 document.body 上，不经过任何插槽 ─────────────────────
		// 以前挂在 conversation.input.left 里，position:fixed 的包含块就变成了输入区容器：
		// 遮罩只盖一条、卡片被挤到底部、背后照常能点、滚轮还能滚页面。那不是 modal，
		// 只是"画在页面上的一个框"。body 的子节点没有祖先 transform，
		// 遮罩天然铺满视口、拦下所有点击。
		var GATE_HOST_CSS = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;overflow:auto;overscroll-behavior:contain";
		var GATE_CARD_CSS = "background:" + BG + ";border:1px solid " + BORDER + ";border-radius:12px;padding:20px 22px;max-width:520px;width:100%;max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;box-shadow:0 24px 64px rgba(0,0,0,0.35);font-size:13px;line-height:1.7;color:" + TEXT;
		var GATE_BTN_CSS = "padding:7px 14px;border-radius:8px;font-size:13px;line-height:18px;transition:background 120ms ease,filter 120ms ease,transform 60ms ease;";
		var GATE_ROW_CSS = "border:1px solid " + BORDER + ";border-radius:10px;padding:8px 10px;margin-top:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;transition:background 120ms ease;";

		function el(tag, css, text) {
			var node = document.createElement(tag);
			if (css) node.style.cssText = css;
			if (text !== undefined) node.textContent = text;
			return node;
		}
		// 弹窗里的元素也要有接触反馈：悬停给底色，按下沉一像素。
		function hoverable(node, stateFn) {
			node.addEventListener("mouseenter", function () { try { stateFn(node, "hover"); } catch (e) { /* 反馈失败不影响点击 */ } });
			node.addEventListener("mouseleave", function () { try { stateFn(node, "idle"); } catch (e) { /* 同上 */ } });
			node.addEventListener("mousedown", function () { try { stateFn(node, "active"); } catch (e) { /* 同上 */ } });
			node.addEventListener("mouseup", function () { try { stateFn(node, "hover"); } catch (e) { /* 同上 */ } });
			return node;
		}
		function domButton(label, primary, onClick) {
			var node = el("button", GATE_BTN_CSS + (primary
				? "border:none;background:" + ACCENT + ";color:#fff;cursor:pointer;"
				: "border:1px solid " + BORDER + ";background:transparent;color:inherit;cursor:pointer;"), label);
			node.type = "button";
			var baseBg = node.style.background;
			hoverable(node, function (target, state) {
				if (target.disabled) return;
				if (primary) {
					target.style.filter = state === "active" ? "brightness(0.92)" : state === "hover" ? "brightness(1.12)" : "none";
				} else {
					target.style.background = state === "active" ? "rgba(127,127,127,0.26)" : state === "hover" ? "rgba(127,127,127,0.16)" : baseBg;
				}
				target.style.transform = state === "active" ? "translateY(1px)" : "none";
			});
			node.addEventListener("click", function (event) {
				try { if (!node.disabled && typeof onClick === "function") onClick(event); } catch (e) { /* 弹窗按钮不能把页面带下去 */ }
			});
			return node;
		}
		// 弹窗里的 ⓘ：同一套气泡，text 传函数以便跟随语言。
		function domInfo(textFn) {
			var node = el("span", "display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:8px;border:1px solid " + BORDER + ";font-size:10px;line-height:1;color:" + DIM + ";flex:0 0 auto;cursor:help;transition:background 120ms ease;", "i");
			var bubble = null;
			hoverable(node, function (target, state) {
				target.style.background = state === "idle" ? "transparent" : "rgba(127,127,127,0.18)";
				if (state === "hover" && bubble === null) {
					try { bubble = showBubble(target.getBoundingClientRect(), str(textFn())); } catch (e) { bubble = null; }
				}
				if (state !== "hover" && bubble !== null) {
					try { if (bubble.parentNode) bubble.parentNode.removeChild(bubble); } catch (e) { /* 同上 */ }
					bubble = null;
				}
			});
			return node;
		}
		function gateRow(engine, title, tipText) {
			var rowNode = el("div", GATE_ROW_CSS);
			hoverable(rowNode, function (target, state) {
				target.style.background = state === "idle" ? "transparent" : "rgba(127,127,127,0.14)";
			});
			var head = el("div", "display:flex;align-items:baseline;gap:8px;flex-wrap:wrap");
			head.appendChild(el("span", "font-weight:600", title));
			head.appendChild(el("span", "font-size:11px;color:" + DIM, str(engine.id) + " v" + str(engine.version)));
			rowNode.appendChild(head);
			rowNode.appendChild(domInfo(tipText));
			return rowNode;
		}

		var gateHost = null;

		function closeEngineGate() {
			if (gateHost !== null && gateHost.parentNode !== null) gateHost.parentNode.removeChild(gateHost);
			gateHost = null;
		}

		function openEngineGate(info) {
			if (gateHost !== null) return;
			var engines = asArray(info !== null && typeof info === "object" ? info.engines : null);
			var acc = null;
			var other = null;
			for (var index = 0; index < engines.length; index += 1) {
				var one = engines[index];
				if (one === null || typeof one !== "object") continue;
				if (str(one.kind) === "acc") { if (acc === null) acc = one; }
				else if (other === null) other = one;
			}
			var busy = false;

			gateHost = el("div", GATE_HOST_CSS);
			gateHost.setAttribute("role", "dialog");
			gateHost.setAttribute("aria-modal", "true");
			// 弹窗开着就别让背后的页面跟着滚
			gateHost.addEventListener("wheel", function (event) {
				if (gateHost.scrollHeight <= gateHost.clientHeight) event.preventDefault();
			}, { passive: false });

			var card = el("div", GATE_CARD_CSS);
			var head = el("div", "display:flex;align-items:center;gap:6px;flex-wrap:wrap");
			head.appendChild(el("span", "font-size:16px;font-weight:600", t("gateTitle")));
			// 长解释不再占版面：整个理由收进标题旁那个 ⓘ。
			head.appendChild(domInfo(function () { return t("gateWhy"); }));
			card.appendChild(head);
			if (other !== null) card.appendChild(gateRow(other, t("gateNameOther"), function () { return t("gateTipOther"); }));
			if (acc !== null) card.appendChild(gateRow(acc, t("gateNameAcc"), function () { return t("gateTipAcc"); }));

			var note = el("div", "font-size:12px;margin-top:10px;text-align:right;line-height:1.6;min-height:18px;");
			var actions = el("div", "display:flex;gap:8px;justify-content:flex-end;margin-top:14px");

			function reset() {
				busy = false;
				keepBtn.disabled = false;
				accBtn.disabled = false;
				keepBtn.style.opacity = "1";
				accBtn.style.opacity = "1";
			}
			function choose(target, choice, label) {
				if (busy) return;
				busy = true;
				keepBtn.disabled = true;
				accBtn.disabled = true;
				keepBtn.style.opacity = "0.55";
				accBtn.style.opacity = "0.55";
				note.style.color = DIM;
				note.textContent = t("gateDisabling", { target: target });
				fetch(API + "/disable?target=" + encodeURIComponent(target), { credentials: "same-origin", method: "POST" })
					.then(function (r) { return r.json(); })
					.then(function (body) {
						if (body !== null && body.ok === true) {
							writeChoice(choice);
							fetch(API + "/reset", { credentials: "same-origin", method: "POST" }).catch(function () { /* 清不掉也不阻塞 */ });
							note.style.color = OK;
							note.textContent = t("gateDone", { target: target, label: label });
							window.setTimeout(closeEngineGate, 2600);
							return;
						}
						note.style.color = BAD;
						note.textContent = t("gateFail", { detail: str(body && body.error) || "?" });
						reset();
					})
					.catch(function (error) {
						note.style.color = BAD;
						note.textContent = t("gateFail", { detail: errorDetail(error) });
						reset();
					});
			}

			var keepBtn = domButton(t("gateKeepOther"), false, function () {
				choose(acc !== null ? str(acc.id) : "dsh-memory-acc", "other", t("gateNameOther"));
			});
			var accBtn = domButton(t("gateKeepAcc"), true, function () {
				choose(other !== null ? str(other.id) : "memory", "acc", t("gateNameAcc"));
			});
			actions.appendChild(keepBtn);
			actions.appendChild(accBtn);
			card.appendChild(actions);
			card.appendChild(note);
			gateHost.appendChild(card);
			document.body.appendChild(gateHost);
			try { accBtn.focus(); } catch (e) { /* 焦点拿不到不算事 */ }
		}

		/** 两个引擎都在 patch 里启用时才弹；查不到就当没事。 */
		function checkEngineGate() {
			return fetch(API + "/engines", { credentials: "same-origin" })
				.then(function (r) { return r.json(); })
				.then(function (body) {
					var inst = body && body.installed;
					var both = inst !== undefined && inst !== null
						? inst.memory === true && inst.acc === true
						: body && body.conflict === true;
					if (both) openEngineGate(body);
					else closeEngineGate();
				})
				.catch(function () { /* 拿不到就不打扰 */ });
		}

		// ── 侧边栏「常驻聊天」与输入框胶囊 ───────────────────────────────────────
		var residentState = { id: "", ws: "" };

		function openResident() {
			// 先进它自己的工作区，再进那一条会话；只开工作区会落到第一条会话上
			if (PLUGIN_CTX === null) return false;
			var ok = false;
			if (residentState.ws.length > 0) {
				try { PLUGIN_CTX.uiWorkspace.openWorkspace(residentState.ws); ok = true; } catch (e) { /* 继续 */ }
			}
			if (residentState.id.length > 0) {
				try { PLUGIN_CTX.uiWorkspace.openSession(residentState.id); ok = true; } catch (e) { /* 继续 */ }
			}
			return ok;
		}

		function ResidentEntry() {
			var readyState = React.useState(null);
			var ready = readyState[0];       // null=读取中, true=已启用, false=未设置
			var setReady = readyState[1];
			var noticeState = React.useState("");
			var notice = noticeState[0];
			var setNotice = noticeState[1];
			useLocaleTick();
			React.useEffect(function () {
				var alive = true;
				fetch(API + "/config", { credentials: "same-origin" })
					.then(function (r) { return r.json(); })
					.then(function (body) {
						if (!alive) return;
						residentState.id = str(body && body.resident);
						residentState.ws = str(body && body.residentWs);
						setReady(residentState.id.length > 0 || residentState.ws.length > 0);
					})
					.catch(function () { if (alive) setReady(false); });
				return function () { alive = false; };
			}, []);
			function click() {
				if (openResident()) return;
				setReady(false);
				setNotice(t("noteSetFolderFirst"));
			}
			var on = ready === true;
			var dotColor = on ? "#2fbf71" : "#8a8a92";
			var label = str(notice).length > 0 ? notice : (ready === null ? t("residentLoading") : on ? t("residentOn") : t("residentOff"));
			// 文案在渲染时定下来：组件跟着语言重画，tooltip 不需要延迟求值。
			var tipText = on ? t("residentTipOn") : t("residentTipOff");
			return h("div", {
				onMouseEnter: function (event) { try { event.currentTarget.style.background = "rgba(127,127,127,0.14)"; } catch (e) { /* 同上 */ } },
				onMouseLeave: function (event) { try { event.currentTarget.style.background = "transparent"; } catch (e) { /* 同上 */ } },
				style: { borderRadius: 8, background: "transparent", transition: "background 120ms ease", padding: "0 2px" }
			},
				h(Tip, { key: "tip", text: tipText },
					h("button", {
						type: "button",
						onClick: click,
						style: {
							display: "flex", alignItems: "center", gap: 8, width: "100%",
							padding: "7px 10px", borderRadius: 8, border: "none",
							background: "transparent", color: "inherit", fontSize: 13,
							cursor: "pointer", textAlign: "left",
							transition: "background 120ms ease, transform 60ms ease"
						},
						onMouseDown: function (event) { try { event.currentTarget.style.transform = "translateY(1px)"; } catch (e) { /* 同上 */ } },
						onMouseUp: function (event) { try { event.currentTarget.style.transform = "none"; } catch (e) { /* 同上 */ } }
					},
						h("span", {
							style: {
								width: 7, height: 7, borderRadius: "50%", display: "inline-block", flex: "0 0 auto",
								background: dotColor, boxShadow: on ? "0 0 6px " + dotColor : "none"
							}
						}),
						h("span", null, t("residentName")),
						h("span", { style: { marginLeft: "auto", fontSize: 11, color: on ? "#2fbf71" : DIM } }, label))));
		}

		// 三态胶囊：记忆（绿）/ ACC（蓝）/ 关闭（灰）
		var CHIP_DOT = { memory: "#2fbf71", acc: "#4a7dff", off: "#8a8a92" };
		var CHIP_LABEL_KEYS = { memory: "chipMemory", acc: "chipAcc", off: "chipOff" };
		var CHIP_ORDER = ["memory", "acc", "off"];

		function AccChip() {
			var modeState = React.useState(null);
			var rawMode = str(modeState[0]);
			// 未知 mode 一律按 off 画：胶囊不能因为服务端多一个值就变空。
			var mode = CHIP_DOT[rawMode] !== undefined ? rawMode : rawMode.length === 0 ? "" : "off";
			var setMode = modeState[1];
			// 两个引擎同时装着时，本引擎按设计让位（工具与上下文注入都停用）。
			// 胶囊必须反映这个事实：否则蓝色的「ACC」会让人以为它在工作。
			// 引擎表有两个字段，含义不同：conflict=两个都在，accToolsActive=本轮真的注册了工具。
			// 让位之后后者仍为 false（apply 只跑一次），所以它才是「现在能不能用」的判据。
			var infoState = React.useState(null);
			var info = infoState[0];
			var setInfo = infoState[1];
			var busyState = React.useState(false);
			var busy = busyState[0] === true;
			var setBusy = busyState[1];
			// 让位胶囊点下去之后要报一句「正在停用 / 已停用谁」。
			var noteState = React.useState("");
			var note = str(noteState[0]);
			var setNote = noteState[1];
			useLocaleTick();
			React.useEffect(function () {
				var alive = true;
				fetch(API + "/engines", { credentials: "same-origin" })
					.then(function (r) { return r.json(); })
					.then(function (body) { if (alive) setInfo(body || {}); })
					.catch(function () { /* 拿不到就按未让位处理 */ });
				return function () { alive = false; };
			}, []);
			React.useEffect(function () {
				var alive = true;
				fetch(API + "/mode", { credentials: "same-origin" })
					.then(function (r) { return r.json(); })
					.then(function (body) { if (alive && body && body.mode) setMode(body.mode); })
					.catch(function () { if (alive) setMode("off"); });
				return function () { alive = false; };
			}, []);
			if (mode.length === 0) return null;
			var yielded = info !== null && info !== undefined && info.accToolsActive === false;
			var conflicted = info !== null && info !== undefined && info.conflict === true;
			// 让位不是终点：点一下就把另一个引擎停掉（写 patch 的 disabled: true）。
			// 停用之后要重启 harness 才轮到 ACC 接管——工具是加载时注册的，
			// 插件在运行时补不了这一步（实测：patch 改完宿主不会重新 apply 本插件）。
			// 不在页面加载时自动做——那等于「装第二个就顶掉第一个」，
			// 而实验室里两个都装着就是为了测共存，一打开就被拆掉就没法测了。
			function takeOver() {
				if (busy) return;
				setBusy(true);
				fetch(API + "/engines", { credentials: "same-origin" })
					.then(function (r) { return r.json(); })
					.then(function (body) {
						var others = asArray(body && body.engines).filter(function (entry) { return str(entry && entry.id) !== "dsh-memory-acc"; });
						var target = others.length > 0 ? str(others[0].id) : "memory";
						return fetch(API + "/disable?target=" + encodeURIComponent(target), { credentials: "same-origin", method: "POST" })
							.then(function (r) { return r.json(); })
							.then(function (result) {
								if (result && result.ok === true) {
									writeChoice("acc");
									fetch(API + "/reset", { credentials: "same-origin", method: "POST" }).catch(function () { /* 清不掉也不阻塞 */ });
									// 不自动刷新：刷新只是重画页面，宿主里 ACC 这一轮仍然没注册过工具。
									setInfo({ engines: [], conflict: false, accToolsActive: false });
									setNote(t("noteDisabled"));
									setBusy(false);
									return;
								}
								setNote(t("noteDisableFail", { detail: str(result && result.error) || "?" }));
								setBusy(false);
							});
					})
					.catch(function (error) { setNote(t("noteDisableFail", { detail: errorDetail(error) })); setBusy(false); });
			}
			if (yielded) {
				var idleText = conflicted ? t("chipYieldedConflict") : t("chipYieldedIdle");
				var idleTip = conflicted ? t("chipYieldedConflictTip") : t("chipYieldedIdleTip");
				return h(Tip, { key: "yielded", text: idleTip },
					h("button", {
						type: "button",
						onClick: conflicted ? takeOver : undefined,
						disabled: busy,
						style: {
							display: "inline-flex", alignItems: "center", padding: "3px 9px",
							borderRadius: 999, border: "1px solid " + BORDER,
							background: "transparent", color: "inherit", fontSize: 12,
							cursor: busy ? "not-allowed" : conflicted ? "pointer" : "default",
							opacity: busy ? 0.75 : 0.62,
							transition: "background 120ms ease, transform 60ms ease"
						},
						onMouseEnter: function (event) { try { if (!busy && conflicted) event.currentTarget.style.background = "rgba(127,127,127,0.16)"; } catch (e) { /* 同上 */ } },
						onMouseLeave: function (event) { try { event.currentTarget.style.background = "transparent"; } catch (e) { /* 同上 */ } },
						onMouseDown: function (event) { try { if (conflicted) event.currentTarget.style.transform = "translateY(1px)"; } catch (e) { /* 同上 */ } },
						onMouseUp: function (event) { try { event.currentTarget.style.transform = "none"; } catch (e) { /* 同上 */ } }
					},
						h("span", {
							style: {
								width: 7, height: 7, borderRadius: "50%", display: "inline-block",
								background: "#8a8a92", marginRight: 6, flex: "0 0 auto"
							}
						}),
						note.length > 0 ? note : (busy ? t("chipTakingOver") : idleText)));
			}
			function cycle() {
				if (busy) return;
				var next = CHIP_ORDER[(CHIP_ORDER.indexOf(mode) + 1) % CHIP_ORDER.length];
				setBusy(true);
				fetch(API + "/mode?mode=" + next, { credentials: "same-origin", method: "POST" })
					.then(function (r) { return r.json(); })
					.then(function (body) { if (body && body.ok) setMode(body.mode); setBusy(false); })
					.catch(function () { setBusy(false); });
			}
			var dot = h("span", {
				style: {
					width: 7, height: 7, borderRadius: "50%", display: "inline-block", flex: "0 0 auto",
					background: CHIP_DOT[mode], marginRight: 6,
					boxShadow: mode === "off" ? "none" : "0 0 6px " + CHIP_DOT[mode]
				}
			});
			return h(Tip, { key: "chip", text: t("chipTip", { label: t(CHIP_LABEL_KEYS[mode]) }) },
				h("button", {
					type: "button",
					onClick: cycle,
					disabled: busy,
					style: {
						display: "inline-flex", alignItems: "center", padding: "3px 9px",
						borderRadius: 999, border: "1px solid " + BORDER,
						background: "transparent", color: "inherit", fontSize: 12,
						cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1,
						transition: "background 120ms ease, transform 60ms ease"
					},
					onMouseEnter: function (event) { try { if (!busy) event.currentTarget.style.background = "rgba(127,127,127,0.16)"; } catch (e) { /* 同上 */ } },
					onMouseLeave: function (event) { try { event.currentTarget.style.background = "transparent"; } catch (e) { /* 同上 */ } },
					onMouseDown: function (event) { try { if (!busy) event.currentTarget.style.transform = "translateY(1px)"; } catch (e) { /* 同上 */ } },
					onMouseUp: function (event) { try { event.currentTarget.style.transform = "none"; } catch (e) { /* 同上 */ } }
				}, dot, t(CHIP_LABEL_KEYS[mode])));
		}

		// ── 设置页：纯渲染，所有输入都是 vm ──────────────────────────────────────
		function engineRows(engines, conflict) {
			var rows = [];
			for (var index = 0; index < engines.length; index += 1) {
				var one = engines[index];
				if (one === null || typeof one !== "object") continue;
				var id = str(one.id);
				rows.push(h("div", {
					key: "engine-" + (id.length > 0 ? id : String(index)),
					onMouseEnter: function (event) { try { event.currentTarget.style.background = "rgba(127,127,127,0.14)"; } catch (e) { /* 同上 */ } },
					onMouseLeave: function (event) { try { event.currentTarget.style.background = "transparent"; } catch (e) { /* 同上 */ } },
					style: { display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 8, background: "transparent", transition: "background 120ms ease", flexWrap: "wrap" }
				},
					h("span", {
						style: {
							width: 7, height: 7, borderRadius: "50%", display: "inline-block", flex: "0 0 auto",
							background: str(one.kind) === "acc" ? "#4a7dff" : "#2fbf71",
							boxShadow: "0 0 6px " + (str(one.kind) === "acc" ? "#4a7dff" : "#2fbf71")
						}
					}),
					h("span", { style: { fontSize: 12 } }, id.length > 0 ? id : "?"),
					badge("v" + str(one.version), DIM),
					badge(str(one.kind), str(one.kind) === "acc" ? ACCENT : OK)));
			}
			if (rows.length === 0) {
				rows.push(h("div", { key: "none", style: { fontSize: 12, color: DIM, padding: "6px 8px" } }, t("valNoEngines")));
			}
			return rows;
		}

		function storyBlock(story) {
			if (story === null || story === undefined) return null;
			var text = story.loading === true ? t("loading") : str(story.text);
			return h("div", { key: "story", style: { marginTop: 6 } },
				h("div", { style: { display: "flex", alignItems: "center", gap: 6, padding: "0 8px" } },
					h("span", { style: { fontSize: 11, color: DIM } }, str(story.name)),
					infoIcon(t("tipStory"))),
				h("pre", {
					style: {
						margin: "6px 8px 2px", padding: "10px 12px", borderRadius: 8,
						border: "1px solid " + BORDER, background: "rgba(127,127,127,0.06)",
						maxHeight: 280, overflow: "auto", whiteSpace: "pre-wrap",
						fontSize: 11, lineHeight: 1.65, fontFamily: "inherit", color: TEXT
					}
				}, text));
		}

		function dreamRows(data, story, actions) {
			var dream = data.dream !== null && typeof data.dream === "object" ? data.dream : {};
			var enabled = dream.enabled === true;
			var perWeek = num(dream.perWeek);
			var count = num(dream.count);
			var rows = [];
			var carry = num(dream.carry);
			// 本周：只给「2 / 2」和一个小小的 +1，欠一次的理由在 tooltip 里。
			var weekValue = String(count === null ? 0 : count) + " / " + String(perWeek === null ? 2 : perWeek);
			var weekActions = [];
			if (carry !== null && carry > 0) {
				weekActions.push(badge(t("valCarry"), WARN, t("tipDreamCarry")));
			}
			rows.push(row([
				h("span", { key: "l", style: { fontSize: 12, color: DIM, flex: "0 0 auto", minWidth: 64 } }, t("lblWeek")),
				h("span", { key: "v", style: { fontSize: 12, flex: "1 1 120px" } }, weekValue),
				h("div", { key: "a", style: { display: "flex", gap: 6, marginLeft: "auto", alignItems: "center" } }, weekActions)
			], { key: "week" }));

			// 下次：只报结果（时间 / 已完成 / 待定），不讲掷色子。
			var nextText = t("valOff");
			if (enabled) {
				if (dream.plan && num(dream.plan.need) === 0) nextText = t("valDoneThisWeek", { n: String(count === null ? 0 : count), m: String(perWeek === null ? 2 : perWeek) });
				else if (num(dream.fireAt) > 0) nextText = t("valScheduled", { time: clockOf(dream.fireAt) });
				else nextText = t("valPending");
			}
			rows.push(kv("next", t("lblNext"), nextText, { tip: t("tipDreamNext") }));

			// 上次：只报结果（「3 天前」），不报时间戳也不报掷色子。
			var lastAgo = agoText(dream.lastAt);
			rows.push(kv("last", t("lblLast"), lastAgo.length > 0 ? lastAgo : t("valNever"), { tip: t("tipDream") }));

			// 每周：四个数字当选项，当前值高亮。
			var weekButtons = [];
			for (var n = 1; n <= 4; n += 1) {
				weekButtons.push(button(String(n), (function (value) {
					return function () { actions.setPerWeek(value); };
				})(n), { key: "per-" + n, active: perWeek === n, disabled: actions.busy }));
			}
			rows.push(row([
				h("span", { key: "l", style: { fontSize: 12, color: DIM, flex: "0 0 auto", minWidth: 64 } }, t("lblPerWeek")),
				h("div", { key: "v", style: { display: "flex", gap: 6, flex: "1 1 160px" } }, weekButtons),
				infoIcon(t("tipPerWeek"))
			], { key: "perweek" }));

			// 开关：真开关，hover 有反馈。
			rows.push(row([
				h("span", { key: "l", style: { fontSize: 12, color: DIM, flex: "0 0 auto", minWidth: 64 } }, t("lblSwitch")),
				h("span", { key: "v", style: { fontSize: 12, flex: "1 1 120px", color: enabled ? OK : DIM } }, enabled ? t("valOn") : t("valOff")),
				h("div", { key: "a", style: { display: "flex", marginLeft: "auto", alignItems: "center" } },
					toggleSwitch(enabled, actions.toggleDreams, actions.busy))
			], { key: "switch" }));

			// 最近一场：版面上只有书名，余味在 tooltip 里。
			var essence = asArray(dream.essence);
			var latest = essence.length > 0 ? essence[essence.length - 1] : null;
			if (latest !== null && typeof latest === "object") {
				var titleText = t("storyTitle", { title: str(latest.title) });
				var bodyText = str(latest.essence);
				rows.push(kv("latest", t("lblLatest"), titleText, {
					tip: (bodyText.length > 0 ? bodyText + "\n" : "") + t("tipLatest"),
					actions: [button(story !== null && story !== undefined && str(story.name) === str(latest.story) ? t("btnStoryHide") : t("btnStory"), function () { actions.openStory(str(latest.story)); }, { key: "story-toggle", active: story !== null && story !== undefined && str(story.name) === str(latest.story), disabled: actions.busy })]
				}));
			}
			if (dream.lastError) {
				rows.push(h("div", { key: "dream-error", style: { fontSize: 11, color: BAD, padding: "2px 8px" } }, t("noteDreamFail", { detail: str(dream.lastError).slice(0, 160) })));
			}
			rows.push(storyBlock(story));
			// 只留「现在做一次梦」：开关已经在上面那一行，同一个状态不放两个把手。
			rows.push(h("div", { key: "dream-actions", style: { display: "flex", gap: 8, padding: "8px 8px 2px", flexWrap: "wrap" } },
				button(actions.busy ? t("noteDreamRunning") : t("btnDreamNow"), actions.runDreamNow, { key: "dream-now", primary: true, disabled: actions.busy, title: t("tipDream") })));
			return rows.filter(Boolean);
		}

		function renderPanel(vm) {
			refreshLocale();
			var data = vm.data;
			var engines = asArray(data.engines);
			var conflict = data.conflict === true;
			var note = vm.note;

			var header = h("div", { key: "head", style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
				h("span", { style: { fontSize: 15, fontWeight: 600, color: TEXT } }, t("title")));

			var enginesSection = sectionBlock("engines", t("secEngines"), t("tipEngines"), conflict ? badge(t("badgeConflict"), WARN, t("tipConflict")) : null,
				engineRows(engines, conflict).concat([
					h("div", { key: "engines-actions", style: { display: "flex", gap: 8, padding: "8px 8px 2px" } },
						button(t("btnRecheck"), vm.onRecheck, { key: "recheck", disabled: vm.busy }))
				]));

			// 常驻聊天：目录只显示最后一段，完整路径在 ⓘ 里。
			var folderPath = str(data.residentDir);
			var folderValue = folderPath.length > 0 ? basename(folderPath) : t("valNotSet");
			var sessionId = str(data.resident);
			var sessionValue = sessionId.length > 0 ? sessionId.slice(0, 10) + "…" : t("valCreatedOnEnter");
			var residentSection = sectionBlock("resident", t("secResident"), t("tipResident"), null, [
				kv("res-dir", t("lblFolder"), folderValue, {
					tip: folderPath.length > 0 ? folderPath + "\n" + t("tipResident") : t("tipResident"),
					mono: folderPath.length > 0,
					actions: [button(folderPath.length > 0 ? t("btnChangeFolder") : t("btnSetFolder"), vm.onSetDir, { key: "set-dir", primary: true, disabled: vm.busy })]
				}),
				kv("res-session", t("lblSession"), sessionValue, {
					tip: sessionId.length > 0 ? sessionId + "\n" + t("tipResidentSession") : t("tipResidentSession"),
					mono: sessionId.length > 0,
					actions: [button(t("btnEnterResident"), vm.onEnterResident, { key: "enter-resident", disabled: vm.busy })]
				})
			]);

			// 存储：路径不进版面，只留标签 + ⓘ + 两个动作。
			var backupRoot = str(data.backupRoot);
			var backupValue = backupRoot.length > 0 ? basename(backupRoot) : t("valNotSet");
			var archiveRoot = str(data.dataRoot);
			var archived = num(data.archived);
			var archivedCount = archived === null ? 0 : archived;
			var encOn = data.encrypt === true;
			var hasKey = data.hasKey === true;
			var storageSection = sectionBlock("storage", t("secStorage"), t("tipStorage"), null, [
				kv("backup", t("lblLocation"), backupValue, {
					tip: (backupRoot.length > 0 ? backupRoot + "\n" : "") + t("tipLocation"),
					mono: backupRoot.length > 0,
					actions: [
						button(t("btnCopyPath"), vm.onCopy, { key: "copy-path", disabled: vm.busy || backupRoot.length === 0, title: t("tipCopyPath") }),
						button(t("btnChooseBackup"), vm.onPickBackup, { key: "pick-backup", disabled: vm.busy })
					]
				}),
				kv("archived", t("lblArchived"), t(archivedCount === 1 ? "valArchivedOne" : "valArchivedMany", { n: String(archivedCount) }), {
					tip: t("tipArchived", { path: archiveRoot.length > 0 ? archiveRoot : t("valNotSet") })
				}),
				kv("encrypt", t("lblEncryption"),
					encOn && !hasKey
						? h("span", null, t("valEncOn"), " ", badge(t("valNoKey"), WARN, t("tipEncryption")))
						: encOn ? t("valEncOn") : t("valEncOff"), {
					tip: t("tipEncryption"),
					color: encOn ? OK : DIM,
					actions: [button(encOn ? t("btnEncOff") : t("btnEncOn"), vm.onToggleEncrypt, { key: "encrypt", disabled: vm.busy })]
				}),
				// 视觉隐藏但仍在 DOM 里：剪贴板不可用时靠它选中路径。
				h("span", { key: "path-holder", id: PATH_ID, "data-path-holder": "1", style: { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } }, backupRoot)
			]);

			var modelSection = sectionBlock("model", t("secModel"), t("tipModel"), null, [
				kv("source", t("lblSource"), hasKey ? t("valSourceManual") : t("valSourceDefault"), {
					tip: hasKey ? t("tipSourceManual") : t("tipSourceDefault")
				}),
				row([
					h("input", {
						key: "key-input",
						type: "password",
						autoComplete: "off",
						value: vm.keyDraft,
						placeholder: hasKey ? t("keyPlaceholderSet") : t("keyPlaceholderEmpty"),
						onChange: function (event) { try { vm.onKeyDraft(str(event.target.value)); } catch (e) { /* 输入不能炸面板 */ } },
						style: {
							flex: "1 1 200px", minWidth: 0, padding: "5px 8px", fontSize: 12,
							fontFamily: MONO, borderRadius: 8, border: "1px solid " + BORDER,
							background: "transparent", color: "inherit"
						}
					}),
					infoIcon(t("tipKeyInput")),
					button(t("btnSaveKey"), vm.onSaveKey, { key: "save-key", disabled: vm.busy })
				], { key: "key-row" })
			]);

			var dreamSection = sectionBlock("dream", t("secDream"), t("tipDream"), null, dreamRows(data, vm.story, vm.dreamActions));

			// 档案：两个人各一行 + 二级记忆存量。
			var persona = data.persona !== null && typeof data.persona === "object" ? data.persona : {};
			var facets = data.facets !== null && typeof data.facets === "object" ? data.facets : {};
			var archiveRows = [];
			var subjects = [{ key: "you", label: t("lblYou") }, { key: "me", label: t("lblMe") }];
			for (var s = 0; s < subjects.length; s += 1) {
				var counts = persona[subjects[s].key] !== null && typeof persona[subjects[s].key] === "object" ? persona[subjects[s].key] : {};
				var parts = [];
				for (var facet in facets) {
					if (!Object.prototype.hasOwnProperty.call(facets, facet)) continue;
					var value = num(counts[facet]);
					if (value !== null && value > 0) parts.push(facetLabel(facet, facets[facet]) + " " + String(value));
				}
				archiveRows.push(kv("persona-" + subjects[s].key, subjects[s].label, parts.length > 0 ? parts.join(" · ") : t("valEmpty"), { tip: t("tipFacts") }));
			}
			var deepCount = num(data.deep);
			archiveRows.push(kv("deep", t("lblFacts"), t((deepCount === null ? 0 : deepCount) === 1 ? "valFactsOne" : "valFactsMany", { n: String(deepCount === null ? 0 : deepCount) }), { tip: t("tipFacts") }));
			var archiveSection = sectionBlock("archive", t("secArchive"), t("tipFacts"), null, archiveRows);

			var children = [header, noteBar(note), enginesSection, residentSection, storageSection, modelSection, dreamSection, archiveSection];

			// 首次进入且还没设常驻：问一次要不要建（说明在 ⓘ 里，版面上只有两个按钮）。
			if (vm.showGuide) {
				children.push(h("div", {
					key: "guide",
					style: {
						position: "fixed", inset: 0, zIndex: 2147483000,
						background: "rgba(0,0,0,0.45)", display: "flex",
						alignItems: "center", justifyContent: "center", padding: 16
					}
				},
					h("div", {
						style: {
							background: BG, border: "1px solid " + BORDER,
							borderRadius: 12, padding: 20, maxWidth: 440, width: "calc(100% - 48px)",
							boxShadow: "0 24px 64px rgba(0,0,0,0.35)", fontSize: 13, color: TEXT
						}
					},
						h("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
							h("span", { style: { fontSize: 15, fontWeight: 600 } }, t("guideTitle")),
							infoIcon(t("tipGuide"))),
						h("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 } },
							button(t("btnLater"), vm.onGuideLater, { key: "guide-later" }),
							button(t("btnChooseFolder"), vm.onGuideChoose, { key: "guide-choose", primary: true })))));
			}

			return h("div", { style: { padding: "4px 2px", maxWidth: 720, color: TEXT, lineHeight: 1.6 } }, children.filter(Boolean));
		}

		function EnginePanel() {
			var dataState = React.useState(null);
			var data = dataState[0];
			var setData = dataState[1];
			var noteState = React.useState({ text: "", kind: "info" });
			var note = noteState[0] !== null && typeof noteState[0] === "object" ? noteState[0] : { text: "", kind: "info" };
			var setNote = noteState[1];
			var keyState = React.useState("");
			var keyDraft = str(keyState[0]);
			var setKeyDraft = keyState[1];
			var storyState = React.useState(null);
			var story = storyState[0];
			var setStory = storyState[1];
			var busyState = React.useState(false);
			var busy = busyState[0] === true;
			var setBusy = busyState[1];
			var guideState = React.useState(false);
			var guideHidden = guideState[0] === true;
			var setGuideHidden = guideState[1];
			useLocaleTick();

			function say(kind, text) {
				try { setNote({ text: str(text), kind: kind }); } catch (e) { /* 状态写不进去也不能炸 */ }
			}
			function reload() {
				return fetch(API + "/panel", { credentials: "same-origin" })
					.then(function (r) { return r.json(); })
					.then(function (body) { setData(body !== null && typeof body === "object" ? body : {}); })
					.catch(function () { say("error", t("readFail")); });
			}
			React.useEffect(function () {
				try { reload(); } catch (e) { /* useEffect 里的异常会打穿整页，必须拦住 */ }
			}, []);

			function currentSessionIds() {
				try {
					var snap = PLUGIN_CTX.uiWorkspace.sessions.list.getSnapshot();
					return asArray(snap && snap.ids).slice();
				} catch (e) { return []; }
			}
			function pickedPath(result) {
				if (typeof result === "string") return result;
				if (result === null || typeof result !== "object" || result.ok !== true) return "";
				if (typeof result.value === "string") return result.value;
				if (result.value !== null && typeof result.value === "object") return str(result.value.path);
				return "";
			}

			async function setDir() {
				say("info", t("notePicking"));
				try {
					var result = await PLUGIN_CTX.uiWorkspace.directoryPicker.pick();
					if (!result || result.ok !== true) { say("info", t("noteCancelled")); return; }
					var picked = pickedPath(result);
					if (picked.length === 0) { say("error", t("noteNoDir")); return; }
					var created = await PLUGIN_CTX.uiWorkspace.workspaces.create({ path: picked });
					var wsId = created && (created.workspaceId || created.id) ? str(created.workspaceId || created.id) : "";
					var sid = "";
					if (wsId.length > 0) {
						var before = currentSessionIds();
						try {
							var session = await PLUGIN_CTX.uiWorkspace.startSession(wsId);
							sid = typeof session === "string" ? session
								: session && (session.sessionId || session.id) ? str(session.sessionId || session.id) : "";
						} catch (e2) { /* 会话没建成 */ }
						if (sid.length === 0) {
							// startSession 没回 id：等一拍，从会话列表里找出新出现的那个
							await new Promise(function (resolve) { window.setTimeout(resolve, 1200); });
							var after = currentSessionIds();
							for (var k = 0; k < after.length; k += 1) {
								if (before.indexOf(after[k]) < 0) { sid = after[k]; break; }
							}
						}
					}
					var q = "?residentDir=" + encodeURIComponent(picked);
					if (wsId.length > 0) q += "&residentWs=" + encodeURIComponent(wsId);
					if (sid.length > 0) q += "&resident=" + encodeURIComponent(sid);
					await fetch(API + "/config" + q, { credentials: "same-origin", method: "POST" });
					residentState.ws = wsId;
					residentState.id = sid;
					say("ok", sid.length > 0 ? t("noteResidentOk") : t("noteResidentPending"));
					reload();
				} catch (e) {
					say("error", t("noteFail", { detail: errorDetail(e) }));
				}
			}

			async function pickBackupDir() {
				say("info", t("notePicking"));
				try {
					var result = await PLUGIN_CTX.uiWorkspace.directoryPicker.pick();
					if (!result || result.ok !== true) { say("info", t("noteCancelled")); return; }
					var picked = pickedPath(result);
					if (picked.length === 0) { say("error", t("noteNoDir")); return; }
					await fetch(API + "/config?backupRoot=" + encodeURIComponent(picked), { credentials: "same-origin", method: "POST" });
					say("ok", t("noteBackupOk"));
					reload();
				} catch (e) { say("error", t("noteFail", { detail: errorDetail(e) })); }
			}

			async function saveKey() {
				var value = str(keyDraft).trim();
				if (value.length === 0) { say("error", t("noteKeyEmpty")); return; }
				try {
					await fetch(API + "/config?key=" + encodeURIComponent(value), { credentials: "same-origin", method: "POST" });
					setKeyDraft("");
					say("ok", t("noteKeyOk"));
					reload();
				} catch (e) { say("error", t("noteFail", { detail: errorDetail(e) })); }
			}

			async function toggleEncrypt() {
				var encOn = data !== null && data.encrypt === true;
				var next = encOn ? "0" : "1";
				try {
					await fetch(API + "/config?encrypt=" + next, { credentials: "same-origin", method: "POST" });
					say("ok", next === "1" ? t("noteEncOnOk") : t("noteEncOffOk"));
					reload();
				} catch (e) { say("error", t("noteFail", { detail: errorDetail(e) })); }
			}

			function copyFallback() {
				try {
					if (typeof document !== "undefined" && typeof window !== "undefined" && typeof window.getSelection === "function" && typeof document.createRange === "function") {
						var node = document.getElementById(PATH_ID);
						if (node !== null && node !== undefined) {
							var range = document.createRange();
							range.selectNodeContents(node);
							var selection = window.getSelection();
							if (selection !== null && selection !== undefined && typeof selection.removeAllRanges === "function") {
								selection.removeAllRanges();
								selection.addRange(range);
								say("info", t("noteCopySelected"));
								return;
							}
						}
					}
				} catch (e) { /* 选不中就走纯提示 */ }
				say("error", t("noteCopyFail"));
			}
			function copyPath() {
				var text = data !== null && typeof data === "object" ? str(data.backupRoot) : "";
				if (text.length === 0) { say("error", t("noteCopyEmpty")); return; }
				try {
					var clip = typeof navigator !== "undefined" ? navigator.clipboard : null;
					if (clip !== null && clip !== undefined && typeof clip.writeText === "function") {
						var writing = clip.writeText(text);
						if (writing !== null && writing !== undefined && typeof writing.then === "function") {
							writing.then(function () { say("ok", t("noteCopyOk")); }, function () { copyFallback(); });
						} else {
							say("ok", t("noteCopyOk"));
						}
						return;
					}
				} catch (e) { /* 退化成选中文本 */ }
				copyFallback();
			}

			function runDreamNow() {
				if (busy) return;
				setBusy(true);
				say("info", t("noteDreamRunning"));
				fetch(API + "/dream?run=1", { credentials: "same-origin", method: "POST" })
					.then(function (r) { return r.json(); })
					.then(function (body) {
						setBusy(false);
						if (body && body.ok === true) {
							var steps = asArray(body.steps).join(" · ");
							say("ok", t("noteDreamDone", { steps: steps.length > 0 ? steps : "ok" }));
						} else {
							var errors = asArray(body && body.errors).join(" ; ");
							say("error", t("noteDreamFail", { detail: errors.length > 0 ? errors : "?" }));
						}
						reload();
					})
					.catch(function (e) { setBusy(false); say("error", t("noteDreamFail", { detail: errorDetail(e) })); reload(); });
			}
			function setPerWeek(value) {
				if (busy) return;
				fetch(API + "/dream?perWeek=" + String(value), { credentials: "same-origin", method: "POST" })
					.then(function (r) { return r.json(); })
					.then(function () { say("ok", t("notePerWeekOk", { n: String(value) })); reload(); })
					.catch(function (e) { say("error", t("noteFail", { detail: errorDetail(e) })); });
			}
			function toggleDreams() {
				if (busy) return;
				var enabled = data !== null && data.dream !== null && typeof data.dream === "object" && data.dream.enabled === true;
				var next = enabled ? "0" : "1";
				fetch(API + "/dream?enabled=" + next, { credentials: "same-origin", method: "POST" })
					.then(function (r) { return r.json(); })
					.then(function () { say("ok", next === "1" ? t("noteDreamOnOk") : t("noteDreamOffOk")); reload(); })
					.catch(function (e) { say("error", t("noteFail", { detail: errorDetail(e) })); });
			}
			function openStory(name) {
				if (story !== null && story !== undefined && str(story.name) === name) { setStory(null); return; }
				setStory({ name: name, loading: true, text: "" });
				fetch(API + "/dream?story=" + encodeURIComponent(name), { credentials: "same-origin" })
					.then(function (r) { return r.json(); })
					.then(function (body) {
						setStory({
							name: name,
							loading: false,
							text: body && body.ok ? str(body.text) : t("noteDreamFail", { detail: str(body && body.error) || "?" })
						});
					})
					.catch(function (e) { setStory({ name: name, loading: false, text: t("noteDreamFail", { detail: errorDetail(e) }) }); });
			}
			function onRecheck() {
				clearChoice();
				// 判据是「弹窗真的挂上去了没有」，而不是猜：checkEngineGate 只有
				// 两个引擎都在时才 openEngineGate，所以 gateHost 就是结论本身。
				checkEngineGate().then(function () {
					say(gateHost !== null ? "ok" : "info", gateHost !== null ? t("noteRecheckedOk") : t("noteRecheckedNone"));
				}, function (error) { say("error", t("noteFail", { detail: errorDetail(error) })); });
			}

			if (data === null) {
				refreshLocale();
				return h("div", { style: { padding: "4px 2px", fontSize: 12, color: DIM } }, t("loading"));
			}

			var wantGuide = false;
			try { wantGuide = window.localStorage.getItem(GUIDE_KEY) !== "1"; } catch (e) { /* private */ }

			var vm = {
				data: data,
				note: note,
				busy: busy,
				keyDraft: keyDraft,
				story: story,
				showGuide: wantGuide && !guideHidden && !data.residentDir,
				onRecheck: onRecheck,
				onSetDir: function () { setDir(); },
				onEnterResident: function () {
					// 设置页不一定同时挂着侧栏入口，用面板自己的数据先补上。
					if (residentState.ws.length === 0) residentState.ws = str(data.residentWs);
					if (residentState.id.length === 0) residentState.id = str(data.resident);
					if (openResident()) return;
					say("error", t("noteNoResident"));
				},
				onCopy: copyPath,
				onPickBackup: function () { pickBackupDir(); },
				onToggleEncrypt: function () { toggleEncrypt(); },
				onKeyDraft: function (value) { setKeyDraft(str(value)); },
				onSaveKey: function () { saveKey(); },
				onGuideLater: function () {
					try { window.localStorage.setItem(GUIDE_KEY, "1"); } catch (e) { /* private */ }
					setGuideHidden(true);
					say("info", t("noteGuideLater"));
					reload();
				},
				onGuideChoose: function () {
					try { window.localStorage.setItem(GUIDE_KEY, "1"); } catch (e) { /* private */ }
					setGuideHidden(true);
					setDir();
				},
				dreamActions: {
					busy: busy,
					runDreamNow: runDreamNow,
					toggleDreams: toggleDreams,
					setPerWeek: setPerWeek,
					openStory: openStory
				}
			};

			try {
				return renderPanel(vm);
			} catch (error) {
				return errorBlock(error);
			}
		}

		// ── 注册 ────────────────────────────────────────────────────────────────
		function apply(ctx) {
			PLUGIN_CTX = ctx;
			// Register in two mounted-anywhere slots: the gate has to be visible whether
			// the person is in a conversation or sitting in Settings, and either slot may
			// be the only one alive at any moment. The component renders nothing but the
			// overlay, so an idle registration is invisible.
			function registerWith(name, id, order, label, Component) {
				try {
					ctx.slots.inject(name, function () {
						var options = { name: name, id: id, order: order };
						if (label !== undefined) options.label = function () { try { refreshLocale(); return typeof label === "function" ? label() : label; } catch (e) { return "Memory · ACC"; } };
						return ctx.slots.register(options, Component);
					});
				} catch (error) {
					if (typeof console !== "undefined") console.warn("dsh-memory-acc: gate not registered in " + name, error);
				}
			}
			// 二选一弹窗不挂插槽：插槽在输入区里，会给 position:fixed 造出错误包含块。
			try {
				var bootGate = function () { checkEngineGate(); };
				if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootGate);
				else bootGate();
				window.addEventListener("focus", function () { checkEngineGate(); });
			} catch (error) { if (typeof console !== "undefined") console.warn("dsh-memory-acc: gate mount failed", error); }
			registerWith("conversation.input.left", "acc-chip", 5, undefined, AccChip);
			// 侧边栏：常驻聊天入口
			// 主位置：侧边栏，和「插件」同级
			try {
				ctx.slots.inject("sidebar.panellist", function () {
					// 不给 label：宿主的 panellist 会把 label 渲染成文字，而本组件已画了整行，
					// 两处都给就会显示两个「常驻聊天」。
					return ctx.slots.register({ name: "sidebar.panellist", id: "acc-resident", order: 5 }, ResidentEntry);
				});
			} catch (e) { if (typeof console !== "undefined") console.warn("acc: sidebar entry failed", e); }
			registerWith("settings.section", "acc-engine-gate-settings", 600, function () { return t("sectionLabel"); }, EnginePanel);
		}

		exports.apply = apply;
		exports.inject = inject;
		// 给测试用的入口：真实的组件函数、文案字典、以及当前语言下的标题。
		exports.EnginePanel = EnginePanel;
		exports.AccChip = AccChip;
		exports.ResidentEntry = ResidentEntry;
		exports.MESSAGES = MESSAGES;
		Object.defineProperty(exports, "TITLE", {
			enumerable: true,
			configurable: true,
			get: function () {
				try { refreshLocale(); return t("title"); } catch (error) { return "Memory engine"; }
			}
		});
		return module.exports;
	}
});
