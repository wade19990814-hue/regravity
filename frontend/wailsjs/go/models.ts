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
	    AlreadyEnglish: boolean;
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
	        this.AlreadyEnglish = source["AlreadyEnglish"];
	        this.Locale = source["Locale"];
	        this.LocaleName = source["LocaleName"];
	        this.BackupPath = source["BackupPath"];
	        this.CleanBackup = source["CleanBackup"];
	        this.WasRunning = source["WasRunning"];
	        this.Forced = source["Forced"];
	        this.Relaunched = source["Relaunched"];
	    }
	}
	export class CompanionPluginStatus {
	    available: boolean;
	    installed: boolean;
	    installDir: string;
	    bundledVersion: string;
	    installedVersion: string;
	    autoUpdate: boolean;
	    upToDate: boolean;
	    updateAvailable: boolean;
	    updateConflict?: boolean;
	    hasLocalEdits: boolean;
	    unmanagedInstall: boolean;
	    modifiedFiles: string[];
	    outdatedFiles: string[];
	
	    static createFrom(source: any = {}) {
	        return new CompanionPluginStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.available = source["available"];
	        this.installed = source["installed"];
	        this.installDir = source["installDir"];
	        this.bundledVersion = source["bundledVersion"];
	        this.installedVersion = source["installedVersion"];
	        this.autoUpdate = source["autoUpdate"];
	        this.upToDate = source["upToDate"];
	        this.updateAvailable = source["updateAvailable"];
	        this.updateConflict = source["updateConflict"];
	        this.hasLocalEdits = source["hasLocalEdits"];
	        this.unmanagedInstall = source["unmanagedInstall"];
	        this.modifiedFiles = source["modifiedFiles"];
	        this.outdatedFiles = source["outdatedFiles"];
	    }
	}
	export class HookExtrasConfig {
	    guardDangerousCommands: boolean;
	    guardSensitiveFiles: boolean;
	
	    static createFrom(source: any = {}) {
	        return new HookExtrasConfig(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.guardDangerousCommands = source["guardDangerousCommands"];
	        this.guardSensitiveFiles = source["guardSensitiveFiles"];
	    }
	}
	export class HookExtrasStatus {
	    guardDangerousCommands: boolean;
	    guardSensitiveFiles: boolean;
	    hooksPath: string;
	
	    static createFrom(source: any = {}) {
	        return new HookExtrasStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.guardDangerousCommands = source["guardDangerousCommands"];
	        this.guardSensitiveFiles = source["guardSensitiveFiles"];
	        this.hooksPath = source["hooksPath"];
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
	export class SavedSetup {
	    Language: string;
	    AppVersion: string;
	    SessionMetrics: boolean;
	    EffortSlider: boolean;
	    FloatingHud: boolean;
	    MessagePins: boolean;
	    CursorStyle: string;
	    AccountModels: boolean;
	    HasFeatures: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SavedSetup(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Language = source["Language"];
	        this.AppVersion = source["AppVersion"];
	        this.SessionMetrics = source["SessionMetrics"];
	        this.EffortSlider = source["EffortSlider"];
	        this.FloatingHud = source["FloatingHud"];
	        this.MessagePins = source["MessagePins"];
	        this.CursorStyle = source["CursorStyle"];
	        this.AccountModels = source["AccountModels"];
	        this.HasFeatures = source["HasFeatures"];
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
	    MessagePins: boolean;
	    CursorStyle: string;
	    CompactRehydrate: boolean;
	    CompactRehydrateRuntime: string;
	    HookExtras?: HookExtrasStatus;
	    HasCleanBackup: boolean;
	    CleanBackupStatus: string;
	    LastPatchedAt?: string;
	    StateIsStale: boolean;
	    PreviousSetup?: SavedSetup;
	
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
	        this.MessagePins = source["MessagePins"];
	        this.CursorStyle = source["CursorStyle"];
	        this.CompactRehydrate = source["CompactRehydrate"];
	        this.CompactRehydrateRuntime = source["CompactRehydrateRuntime"];
	        this.HookExtras = this.convertValues(source["HookExtras"], HookExtrasStatus);
	        this.HasCleanBackup = source["HasCleanBackup"];
	        this.CleanBackupStatus = source["CleanBackupStatus"];
	        this.LastPatchedAt = source["LastPatchedAt"];
	        this.StateIsStale = source["StateIsStale"];
	        this.PreviousSetup = this.convertValues(source["PreviousSetup"], SavedSetup);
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

export namespace netcheck {
	
	export class LeakObservation {
	    state: string;
	    udpState?: string;
	    udpIp?: string;
	    udpRegion?: string;
	    dnsResolver?: string;
	    dnsRegion?: string;
	    dnsIp?: string;
	    ecsState?: string;
	    ecsPrefix?: string;

	    static createFrom(source: any = {}) {
	        return new LeakObservation(source);
	    }

	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.state = source["state"];
	        this.udpState = source["udpState"];
	        this.udpIp = source["udpIp"];
	        this.udpRegion = source["udpRegion"];
	        this.dnsResolver = source["dnsResolver"];
	        this.dnsRegion = source["dnsRegion"];
	        this.dnsIp = source["dnsIp"];
	        this.ecsState = source["ecsState"];
	        this.ecsPrefix = source["ecsPrefix"];
	    }
	}
	export class StageTiming {
	    dnsMs: number;
	    tcpMs: number;
	    tlsMs: number;
	    ttfbMs: number;
	    totalMs: number;
	
	    static createFrom(source: any = {}) {
	        return new StageTiming(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.dnsMs = source["dnsMs"];
	        this.tcpMs = source["tcpMs"];
	        this.tlsMs = source["tlsMs"];
	        this.ttfbMs = source["ttfbMs"];
	        this.totalMs = source["totalMs"];
	    }
	}
	export class ProbeResult {
	    id: string;
	    name: string;
	    category: string;
	    status: string;
	    statusCode?: number;
	    region?: string;
	    detail?: string;
	    hintKey?: string;
	    latencyMs?: number;
	    jitterMs?: number;
	    timing?: StageTiming;
	    targetUrl?: string;
	
	    static createFrom(source: any = {}) {
	        return new ProbeResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.category = source["category"];
	        this.status = source["status"];
	        this.statusCode = source["statusCode"];
	        this.region = source["region"];
	        this.detail = source["detail"];
	        this.hintKey = source["hintKey"];
	        this.latencyMs = source["latencyMs"];
	        this.jitterMs = source["jitterMs"];
	        this.timing = this.convertValues(source["timing"], StageTiming);
	        this.targetUrl = source["targetUrl"];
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
	export class ExitInfo {
	    available: boolean;
	    ip?: string;
	    countryCode?: string;
	    country?: string;
	    city?: string;
	    asn?: string;
	    isp?: string;
	    latencyMs?: number;
	    error?: string;
	
	    static createFrom(source: any = {}) {
	        return new ExitInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.available = source["available"];
	        this.ip = source["ip"];
	        this.countryCode = source["countryCode"];
	        this.country = source["country"];
	        this.city = source["city"];
	        this.asn = source["asn"];
	        this.isp = source["isp"];
	        this.latencyMs = source["latencyMs"];
	        this.error = source["error"];
	    }
	}
	export class ProxyEnvInfo {
	    systemProxyEnabled: boolean;
	    systemProxyServer?: string;
	    systemProxyOverride?: string;
	    envHttpProxy?: string;
	    envHttpsProxy?: string;
	    envAllProxy?: string;
	    tunActive: boolean;
	    tunAdapters?: string[];
	    effectiveMode: string;
	    effectiveProxy?: string;
	
	    static createFrom(source: any = {}) {
	        return new ProxyEnvInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.systemProxyEnabled = source["systemProxyEnabled"];
	        this.systemProxyServer = source["systemProxyServer"];
	        this.systemProxyOverride = source["systemProxyOverride"];
	        this.envHttpProxy = source["envHttpProxy"];
	        this.envHttpsProxy = source["envHttpsProxy"];
	        this.envAllProxy = source["envAllProxy"];
	        this.tunActive = source["tunActive"];
	        this.tunAdapters = source["tunAdapters"];
	        this.effectiveMode = source["effectiveMode"];
	        this.effectiveProxy = source["effectiveProxy"];
	    }
	}
	export class ExitObservation {
	    name: string;
	    ip?: string;
	    label?: string;
	    sameAsMain?: boolean;
	    family?: string;
	    region?: string;
	    latencyMs?: number;
	    statusCode?: number;
	    error?: string;

	    static createFrom(source: any = {}) {
	        return new ExitObservation(source);
	    }

	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.ip = source["ip"];
	        this.label = source["label"];
	        this.sameAsMain = source["sameAsMain"];
	        this.family = source["family"];
	        this.region = source["region"];
	        this.latencyMs = source["latencyMs"];
	        this.statusCode = source["statusCode"];
	        this.error = source["error"];
	    }
	}
	export class DNSObservation {
	    host: string;
	    family: string;
	    state: string;
	    ms: number;
	    repeat: number;
	    route?: string;
	    virtual?: boolean;

	    static createFrom(source: any = {}) {
	        return new DNSObservation(source);
	    }

	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.host = source["host"];
	        this.family = source["family"];
	        this.state = source["state"];
	        this.ms = source["ms"];
	        this.repeat = source["repeat"];
	        this.route = source["route"];
	        this.virtual = source["virtual"];
	    }
	}
	export class Diagnostics {
	    dns?: DNSObservation[];
	    exits?: ExitObservation[];
	    leak: LeakObservation;
	    referenceMs?: number;
	    route4?: string;
	    route6?: string;
	    fakeIp?: boolean;
	    explicit: boolean;
	    localMatch?: boolean;

	    static createFrom(source: any = {}) {
	        return new Diagnostics(source);
	    }

	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.dns = this.convertValues(source["dns"], DNSObservation);
	        this.exits = this.convertValues(source["exits"], ExitObservation);
	        this.leak = this.convertValues(source["leak"], LeakObservation);
	        this.referenceMs = source["referenceMs"];
	        this.route4 = source["route4"];
	        this.route6 = source["route6"];
	        this.fakeIp = source["fakeIp"];
	        this.explicit = source["explicit"];
	        this.localMatch = source["localMatch"];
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
	export class CheckReport {
	    diagnostics: Diagnostics;
	    mode: string;
	    proxyMode: string;
	    proxyUsed?: string;
	    env: ProxyEnvInfo;
	    ipv4: ExitInfo;
	    ipv6: ExitInfo;
	    dualStackMismatch: boolean;
	    restrictedRegion: boolean;
	    warnings?: string[];
	    probes: ProbeResult[];
	    checkedAt: number;
	    durationMs: number;
	
	    static createFrom(source: any = {}) {
	        return new CheckReport(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.diagnostics = this.convertValues(source["diagnostics"], Diagnostics);
	        this.mode = source["mode"];
	        this.proxyMode = source["proxyMode"];
	        this.proxyUsed = source["proxyUsed"];
	        this.env = this.convertValues(source["env"], ProxyEnvInfo);
	        this.ipv4 = this.convertValues(source["ipv4"], ExitInfo);
	        this.ipv6 = this.convertValues(source["ipv6"], ExitInfo);
	        this.dualStackMismatch = source["dualStackMismatch"];
	        this.restrictedRegion = source["restrictedRegion"];
	        this.warnings = source["warnings"];
	        this.probes = this.convertValues(source["probes"], ProbeResult);
	        this.checkedAt = source["checkedAt"];
	        this.durationMs = source["durationMs"];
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
	
	
	



	export class SpeedTestResult {
	    downloadMbps: number;
	    uploadMbps: number;
	    downloadBytes: number;
	    uploadBytes: number;
	    latencyMs: number;
	    jitterMs: number;
	    durationMs: number;
	    proxyUsed?: string;
	    canceled?: boolean;
	    error?: string;
	
	    static createFrom(source: any = {}) {
	        return new SpeedTestResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.downloadMbps = source["downloadMbps"];
	        this.uploadMbps = source["uploadMbps"];
	        this.downloadBytes = source["downloadBytes"];
	        this.uploadBytes = source["uploadBytes"];
	        this.latencyMs = source["latencyMs"];
	        this.jitterMs = source["jitterMs"];
	        this.durationMs = source["durationMs"];
	        this.proxyUsed = source["proxyUsed"];
	        this.canceled = source["canceled"];
	        this.error = source["error"];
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

export namespace sessions {
	
	export class Bookmark {
	    id: string;
	    sessionId: string;
	    sessionTitle: string;
	    workspace: string;
	    stepIndex: number;
	    turnOrdinal?: number;
	    anchorHash?: string;
	    isSelection?: boolean;
	    pinnedToMemory?: boolean;
	    injectMode?: string;
	    role: string;
	    excerpt: string;
	    note: string;
	    createdAtMs: number;
	    updatedAtMs: number;
	
	    static createFrom(source: any = {}) {
	        return new Bookmark(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.sessionId = source["sessionId"];
	        this.sessionTitle = source["sessionTitle"];
	        this.workspace = source["workspace"];
	        this.stepIndex = source["stepIndex"];
	        this.turnOrdinal = source["turnOrdinal"];
	        this.anchorHash = source["anchorHash"];
	        this.isSelection = source["isSelection"];
	        this.pinnedToMemory = source["pinnedToMemory"];
	        this.injectMode = source["injectMode"];
	        this.role = source["role"];
	        this.excerpt = source["excerpt"];
	        this.note = source["note"];
	        this.createdAtMs = source["createdAtMs"];
	        this.updatedAtMs = source["updatedAtMs"];
	    }
	}
	export class Message {
	    stepIndex: number;
	    role: string;
	    timestampMs: number;
	    model?: string;
	    content: string;
	    thinking?: string;
	    toolNames?: string[];
	    bookmarked?: boolean;
	    bookmarkId?: string;
	    note?: string;
	    pinnedToMemory?: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Message(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.stepIndex = source["stepIndex"];
	        this.role = source["role"];
	        this.timestampMs = source["timestampMs"];
	        this.model = source["model"];
	        this.content = source["content"];
	        this.thinking = source["thinking"];
	        this.toolNames = source["toolNames"];
	        this.bookmarked = source["bookmarked"];
	        this.bookmarkId = source["bookmarkId"];
	        this.note = source["note"];
	        this.pinnedToMemory = source["pinnedToMemory"];
	    }
	}
	export class Note {
	    id: string;
	    title: string;
	    content: string;
	    sessionId?: string;
	    sessionTitle?: string;
	    workspace?: string;
	    sourcePinId?: string;
	    createdAtMs: number;
	    updatedAtMs: number;
	
	    static createFrom(source: any = {}) {
	        return new Note(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.content = source["content"];
	        this.sessionId = source["sessionId"];
	        this.sessionTitle = source["sessionTitle"];
	        this.workspace = source["workspace"];
	        this.sourcePinId = source["sourcePinId"];
	        this.createdAtMs = source["createdAtMs"];
	        this.updatedAtMs = source["updatedAtMs"];
	    }
	}
	export class RecycleFailure {
	    id: string;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new RecycleFailure(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.error = source["error"];
	    }
	}
	export class RecycleResult {
	    recycledIds: string[];
	    freedBytes: number;
	    failed?: RecycleFailure[];
	
	    static createFrom(source: any = {}) {
	        return new RecycleResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.recycledIds = source["recycledIds"];
	        this.freedBytes = source["freedBytes"];
	        this.failed = this.convertValues(source["failed"], RecycleFailure);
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
	export class SaveBookmarkRequest {
	    id?: string;
	    sessionId: string;
	    sessionTitle: string;
	    workspace: string;
	    stepIndex: number;
	    turnOrdinal?: number;
	    anchorHash?: string;
	    isSelection?: boolean;
	    pinnedToMemory?: boolean;
	    injectMode?: string;
	    role: string;
	    excerpt: string;
	    note: string;
	
	    static createFrom(source: any = {}) {
	        return new SaveBookmarkRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.sessionId = source["sessionId"];
	        this.sessionTitle = source["sessionTitle"];
	        this.workspace = source["workspace"];
	        this.stepIndex = source["stepIndex"];
	        this.turnOrdinal = source["turnOrdinal"];
	        this.anchorHash = source["anchorHash"];
	        this.isSelection = source["isSelection"];
	        this.pinnedToMemory = source["pinnedToMemory"];
	        this.injectMode = source["injectMode"];
	        this.role = source["role"];
	        this.excerpt = source["excerpt"];
	        this.note = source["note"];
	    }
	}
	export class SaveNoteRequest {
	    id?: string;
	    title: string;
	    content: string;
	    sessionId?: string;
	    sessionTitle?: string;
	    workspace?: string;
	    sourcePinId?: string;
	
	    static createFrom(source: any = {}) {
	        return new SaveNoteRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.content = source["content"];
	        this.sessionId = source["sessionId"];
	        this.sessionTitle = source["sessionTitle"];
	        this.workspace = source["workspace"];
	        this.sourcePinId = source["sourcePinId"];
	    }
	}
	export class SessionDetail {
	    id: string;
	    title: string;
	    workspace: string;
	    lastActiveMs: number;
	    sizeBytes: number;
	    messageCount: number;
	    archived?: boolean;
	    isSubagent?: boolean;
	    agentName?: string;
	    sessionBookmarked?: boolean;
	    sessionBookmarkId?: string;
	    sessionNote?: string;
	    pinnedItems?: Bookmark[];
	    messages: Message[];
	
	    static createFrom(source: any = {}) {
	        return new SessionDetail(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.workspace = source["workspace"];
	        this.lastActiveMs = source["lastActiveMs"];
	        this.sizeBytes = source["sizeBytes"];
	        this.messageCount = source["messageCount"];
	        this.archived = source["archived"];
	        this.isSubagent = source["isSubagent"];
	        this.agentName = source["agentName"];
	        this.sessionBookmarked = source["sessionBookmarked"];
	        this.sessionBookmarkId = source["sessionBookmarkId"];
	        this.sessionNote = source["sessionNote"];
	        this.pinnedItems = this.convertValues(source["pinnedItems"], Bookmark);
	        this.messages = this.convertValues(source["messages"], Message);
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
	export class SessionSummary {
	    id: string;
	    title: string;
	    workspace: string;
	    lastActiveMs: number;
	    sizeBytes: number;
	    messageCount: number;
	    hasTranscript: boolean;
	    archived?: boolean;
	    isSubagent?: boolean;
	    agentName?: string;
	    bookmarkCount: number;
	    sessionBookmarked?: boolean;
	    snippet?: string;
	    matchCount?: number;
	
	    static createFrom(source: any = {}) {
	        return new SessionSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.workspace = source["workspace"];
	        this.lastActiveMs = source["lastActiveMs"];
	        this.sizeBytes = source["sizeBytes"];
	        this.messageCount = source["messageCount"];
	        this.hasTranscript = source["hasTranscript"];
	        this.archived = source["archived"];
	        this.isSubagent = source["isSubagent"];
	        this.agentName = source["agentName"];
	        this.bookmarkCount = source["bookmarkCount"];
	        this.sessionBookmarked = source["sessionBookmarked"];
	        this.snippet = source["snippet"];
	        this.matchCount = source["matchCount"];
	    }
	}
	export class SessionListResult {
	    totalCount: number;
	    archivedCount?: number;
	    subagentCount?: number;
	    subagentArchivedCount?: number;
	    subagentSizeBytes?: number;
	    totalSizeBytes: number;
	    bookmarkCount: number;
	    workspaces: string[];
	    workspaceCounts?: Record<string, number>;
	    sessions: SessionSummary[];
	
	    static createFrom(source: any = {}) {
	        return new SessionListResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.totalCount = source["totalCount"];
	        this.archivedCount = source["archivedCount"];
	        this.subagentCount = source["subagentCount"];
	        this.subagentArchivedCount = source["subagentArchivedCount"];
	        this.subagentSizeBytes = source["subagentSizeBytes"];
	        this.totalSizeBytes = source["totalSizeBytes"];
	        this.bookmarkCount = source["bookmarkCount"];
	        this.workspaces = source["workspaces"];
	        this.workspaceCounts = source["workspaceCounts"];
	        this.sessions = this.convertValues(source["sessions"], SessionSummary);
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

export namespace usage {
	
	export class CacheAlert {
	    id: string;
	    title: string;
	    workspace: string;
	    turns: number;
	    total: number;
	    avgCacheRate: number;
	    drops: number;
	    switches: number;
	    issues: string[];
	
	    static createFrom(source: any = {}) {
	        return new CacheAlert(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.workspace = source["workspace"];
	        this.turns = source["turns"];
	        this.total = source["total"];
	        this.avgCacheRate = source["avgCacheRate"];
	        this.drops = source["drops"];
	        this.switches = source["switches"];
	        this.issues = source["issues"];
	    }
	}
	export class ResponseModelUsage {
	    id: string;
	    turns: number;
	    total: number;
	
	    static createFrom(source: any = {}) {
	        return new ResponseModelUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.turns = source["turns"];
	        this.total = source["total"];
	    }
	}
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
	    estimatedCostUsd: number;
	    responseModels?: ResponseModelUsage[];
	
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
	        this.estimatedCostUsd = source["estimatedCostUsd"];
	        this.responseModels = this.convertValues(source["responseModels"], ResponseModelUsage);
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
	export class ConversationUsage {
	    id: string;
	    title: string;
	    workspace: string;
	    lastActiveMs: number;
	    isSubagent?: boolean;
	    agentName?: string;
	    estimatedCostUsd: number;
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
	        this.isSubagent = source["isSubagent"];
	        this.agentName = source["agentName"];
	        this.estimatedCostUsd = source["estimatedCostUsd"];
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
	export class WorkspaceUsage {
	    workspace: string;
	    conversations: number;
	    input: number;
	    thinking: number;
	    output: number;
	    cacheRead: number;
	    cacheWrite: number;
	    cache: number;
	    total: number;
	    turns: number;
	    estimatedCostUsd: number;
	
	    static createFrom(source: any = {}) {
	        return new WorkspaceUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.workspace = source["workspace"];
	        this.conversations = source["conversations"];
	        this.input = source["input"];
	        this.thinking = source["thinking"];
	        this.output = source["output"];
	        this.cacheRead = source["cacheRead"];
	        this.cacheWrite = source["cacheWrite"];
	        this.cache = source["cache"];
	        this.total = source["total"];
	        this.turns = source["turns"];
	        this.estimatedCostUsd = source["estimatedCostUsd"];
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
	    estimatedCostUsd: number;
	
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
	        this.estimatedCostUsd = source["estimatedCostUsd"];
	    }
	}
	export class Dashboard {
	    range: string;
	    summary: SummaryStats;
	    activity: DailyActivity[];
	    trend: DailyTrend[];
	    models: ModelUsage[];
	    workspaces: WorkspaceUsage[];
	    cacheAlerts?: CacheAlert[];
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
	        this.workspaces = this.convertValues(source["workspaces"], WorkspaceUsage);
	        this.cacheAlerts = this.convertValues(source["cacheAlerts"], CacheAlert);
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
	
	
	
	
	export class TurnUsage {
	    index: number;
	    timestampMs: number;
	    model: string;
	    responseModel?: string;
	    input: number;
	    thinking: number;
	    output: number;
	    cacheRead: number;
	    cacheWrite: number;
	    total: number;
	    cacheRate: number;
	
	    static createFrom(source: any = {}) {
	        return new TurnUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.index = source["index"];
	        this.timestampMs = source["timestampMs"];
	        this.model = source["model"];
	        this.responseModel = source["responseModel"];
	        this.input = source["input"];
	        this.thinking = source["thinking"];
	        this.output = source["output"];
	        this.cacheRead = source["cacheRead"];
	        this.cacheWrite = source["cacheWrite"];
	        this.total = source["total"];
	        this.cacheRate = source["cacheRate"];
	    }
	}

}

