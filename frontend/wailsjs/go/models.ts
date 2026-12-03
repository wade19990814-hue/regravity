export namespace app {
	
	export class UpdateCheckResult {
	    release?: selfupdate.Release;
	    error?: string;
	    retryAt?: number;
	
	    static createFrom(source: any = {}) {
	        return new UpdateCheckResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.release = this.convertValues(source["release"], selfupdate.Release);
	        this.error = source["error"];
	        this.retryAt = source["retryAt"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace core {
	
	export class ApplyResult {
	    Locale: string;
	    LocaleName: string;
	    BackupPath: string;
	    CleanBackup: string;
	    WasRunning: boolean;
	    Forced: boolean;
	    Relaunched: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ApplyResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Locale = source["Locale"];
	        this.LocaleName = source["LocaleName"];
	        this.BackupPath = source["BackupPath"];
	        this.CleanBackup = source["CleanBackup"];
	        this.WasRunning = source["WasRunning"];
	        this.Forced = source["Forced"];
	        this.Relaunched = source["Relaunched"];
	    }
	}
	export class LocaleInfo {
	    code: string;
	    name: string;
	    englishName: string;
	    translations: number;
	    coverage: number;
	
	    static createFrom(source: any = {}) {
	        return new LocaleInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.code = source["code"];
	        this.name = source["name"];
	        this.englishName = source["englishName"];
	        this.translations = source["translations"];
	        this.coverage = source["coverage"];
	    }
	}
	export class RehydrateStatus {
	    enabled: boolean;
	    runtime: string;
	    hooksPath: string;
	    scriptPath: string;
	
	    static createFrom(source: any = {}) {
	        return new RehydrateStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.enabled = source["enabled"];
	        this.runtime = source["runtime"];
	        this.hooksPath = source["hooksPath"];
	        this.scriptPath = source["scriptPath"];
	    }
	}
	export class RestoreResult {
	    AlreadyEnglish: boolean;
	    BackupPath: string;
	    WasRunning: boolean;
	    Forced: boolean;
	    Relaunched: boolean;
	
	    static createFrom(source: any = {}) {
	        return new RestoreResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.AlreadyEnglish = source["AlreadyEnglish"];
	        this.BackupPath = source["BackupPath"];
	        this.WasRunning = source["WasRunning"];
	        this.Forced = source["Forced"];
	        this.Relaunched = source["Relaunched"];
	    }
	}
	export class Status {
	    AppDir: string;
	    ResourcesDir: string;
	    AsarPath: string;
	    CleanBackupPath: string;
	    StatePath: string;
	    AppVersion: string;
	    CurrentLanguage: string;
	    LocaleName: string;
	    AccountModels: boolean;
	    AccountModelsSupported: boolean;
	    SessionMetrics: boolean;
	    EffortSlider: boolean;
	    FloatingHud: boolean;
	    CompactRehydrate: boolean;
	    CompactRehydrateRuntime: string;
	    HasCleanBackup: boolean;
	    CleanBackupStatus: string;
	    LastPatchedAt?: string;
	    StateIsStale: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Status(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.AppDir = source["AppDir"];
	        this.ResourcesDir = source["ResourcesDir"];
	        this.AsarPath = source["AsarPath"];
	        this.CleanBackupPath = source["CleanBackupPath"];
	        this.StatePath = source["StatePath"];
	        this.AppVersion = source["AppVersion"];
	        this.CurrentLanguage = source["CurrentLanguage"];
	        this.LocaleName = source["LocaleName"];
	        this.AccountModels = source["AccountModels"];
	        this.AccountModelsSupported = source["AccountModelsSupported"];
	        this.SessionMetrics = source["SessionMetrics"];
	        this.EffortSlider = source["EffortSlider"];
	        this.FloatingHud = source["FloatingHud"];
	        this.CompactRehydrate = source["CompactRehydrate"];
	        this.CompactRehydrateRuntime = source["CompactRehydrateRuntime"];
	        this.HasCleanBackup = source["HasCleanBackup"];
	        this.CleanBackupStatus = source["CleanBackupStatus"];
	        this.LastPatchedAt = source["LastPatchedAt"];
	        this.StateIsStale = source["StateIsStale"];
	    }
	}

}

export namespace selfupdate {
	
	export class Release {
	    version: string;
	    notes: string;
	    available: boolean;
	    retryAt?: number;
	
	    static createFrom(source: any = {}) {
	        return new Release(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.notes = source["notes"];
	        this.available = source["available"];
	        this.retryAt = source["retryAt"];
	    }
	}

}

export namespace usage {
	
	export class ModelUsage {
	    model: string;
	    input: number;
	    thinking: number;
	    output: number;
	    cacheRead: number;
	    cacheWrite: number;
	    cache: number;
	    total: number;
	    turns: number;
	
	    static createFrom(source: any = {}) {
	        return new ModelUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.model = source["model"];
	        this.input = source["input"];
	        this.thinking = source["thinking"];
	        this.output = source["output"];
	        this.cacheRead = source["cacheRead"];
	        this.cacheWrite = source["cacheWrite"];
	        this.cache = source["cache"];
	        this.total = source["total"];
	        this.turns = source["turns"];
	    }
	}
	export class ConversationUsage {
	    id: string;
	    title: string;
	    workspace: string;
	    lastActiveMs: number;
	    input: number;
	    thinking: number;
	    output: number;
	    cacheRead: number;
	    cacheWrite: number;
	    cache: number;
	    total: number;
	    turns: number;
	    models: ModelUsage[];
	
	    static createFrom(source: any = {}) {
	        return new ConversationUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.workspace = source["workspace"];
	        this.lastActiveMs = source["lastActiveMs"];
	        this.input = source["input"];
	        this.thinking = source["thinking"];
	        this.output = source["output"];
	        this.cacheRead = source["cacheRead"];
	        this.cacheWrite = source["cacheWrite"];
	        this.cache = source["cache"];
	        this.total = source["total"];
	        this.turns = source["turns"];
	        this.models = this.convertValues(source["models"], ModelUsage);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class DailyActivity {
	    date: string;
	    total: number;
	    turns: number;
	
	    static createFrom(source: any = {}) {
	        return new DailyActivity(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.date = source["date"];
	        this.total = source["total"];
	        this.turns = source["turns"];
	    }
	}
	export class DailyTrend {
	    date: string;
	    input: number;
	    thinking: number;
	    output: number;
	    cacheRead: number;
	    cacheWrite: number;
	    cache: number;
	    total: number;
	    turns: number;
	
	    static createFrom(source: any = {}) {
	        return new DailyTrend(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.date = source["date"];
	        this.input = source["input"];
	        this.thinking = source["thinking"];
	        this.output = source["output"];
	        this.cacheRead = source["cacheRead"];
	        this.cacheWrite = source["cacheWrite"];
	        this.cache = source["cache"];
	        this.total = source["total"];
	        this.turns = source["turns"];
	    }
	}
	export class ScanMeta {
	    dataDir: string;
	    scannedCount: number;
	    cachedCount: number;
	    durationMs: number;
	
	    static createFrom(source: any = {}) {
	        return new ScanMeta(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.dataDir = source["dataDir"];
	        this.scannedCount = source["scannedCount"];
	        this.cachedCount = source["cachedCount"];
	        this.durationMs = source["durationMs"];
	    }
	}
	export class SummaryStats {
	    input: number;
	    thinking: number;
	    output: number;
	    cacheRead: number;
	    cacheWrite: number;
	    cache: number;
	    total: number;
	    turns: number;
	    conversations: number;
	
	    static createFrom(source: any = {}) {
	        return new SummaryStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.input = source["input"];
	        this.thinking = source["thinking"];
	        this.output = source["output"];
	        this.cacheRead = source["cacheRead"];
	        this.cacheWrite = source["cacheWrite"];
	        this.cache = source["cache"];
	        this.total = source["total"];
	        this.turns = source["turns"];
	        this.conversations = source["conversations"];
	    }
	}
	export class Dashboard {
	    range: string;
	    summary: SummaryStats;
	    activity: DailyActivity[];
	    trend: DailyTrend[];
	    models: ModelUsage[];
	    conversations: ConversationUsage[];
	    meta: ScanMeta;
	
	    static createFrom(source: any = {}) {
	        return new Dashboard(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.range = source["range"];
	        this.summary = this.convertValues(source["summary"], SummaryStats);
	        this.activity = this.convertValues(source["activity"], DailyActivity);
	        this.trend = this.convertValues(source["trend"], DailyTrend);
	        this.models = this.convertValues(source["models"], ModelUsage);
	        this.conversations = this.convertValues(source["conversations"], ConversationUsage);
	        this.meta = this.convertValues(source["meta"], ScanMeta);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	

}

