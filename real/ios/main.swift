// Dead Grid on the phone: the game's own files, inside the app, on the whole screen.
// It plays without a net. With one, it fetches changed files quietly, checks each against its sum, and uses them from the next start on.
import UIKit
import WebKit
import AVFoundation
import CryptoKit

struct List: Codable { var v: Int; var files: [String: String] }

final class Updates {
    static let shared = Updates()
    private let from = URL(string: "https://raw.githubusercontent.com/lakhibaruah117/dead-grid/claude/project-thread-jrold3/real/")!
    let bundle = Bundle.main.resourceURL!.appendingPathComponent("game").standardizedFileURL
    private let home = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    lazy var newer = home.appendingPathComponent("newer").standardizedFileURL
    private lazy var stage = home.appendingPathComponent("stage").standardizedFileURL
    private let fm = FileManager.default
    private func read(_ u: URL) -> List? { (try? Data(contentsOf: u)).flatMap { try? JSONDecoder().decode(List.self, from: $0) } }
    private lazy var own = read(Bundle.main.resourceURL!.appendingPathComponent("files.json")) ?? List(v: 0, files: [:])
    private var have: List { read(newer.appendingPathComponent("files.json")) ?? own }
    // at the start: a newer app, or an update that twice failed to open, clears the update away
    func begin() {
        try? fm.createDirectory(at: home, withIntermediateDirectories: true)
        let d = UserDefaults.standard, tries = d.integer(forKey: "tries")
        if fm.fileExists(atPath: newer.path), have.v <= own.v || tries >= 2 { if have.v > own.v { d.set(have.v, forKey: "bad") }; try? fm.removeItem(at: newer); d.set(0, forKey: "tries") } else { d.set(tries + 1, forKey: "tries") }
    }
    func opened() { UserDefaults.standard.set(0, forKey: "tries"); Task.detached(priority: .utility) { try? await self.look() } }
    private func get(_ path: String) async throws -> Data {
        let (data, r) = try await URLSession.shared.data(for: URLRequest(url: from.appendingPathComponent(path), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 60))
        guard (r as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return data
    }
    private func look() async throws {
        let raw = try await get("files.json"), next = try JSONDecoder().decode(List.self, from: raw), now = have
        guard next.v > now.v, next.v != UserDefaults.standard.integer(forKey: "bad"), next.files["index.html"] != nil else { return }
        try? fm.removeItem(at: stage); try fm.createDirectory(at: stage, withIntermediateDirectories: true)
        for (path, sum) in next.files {
            let to = stage.appendingPathComponent(path).standardizedFileURL
            guard to.path.hasPrefix(stage.path + "/") else { throw URLError(.badURL) }
            if own.files[path] == sum { continue }
            try fm.createDirectory(at: to.deletingLastPathComponent(), withIntermediateDirectories: true)
            if now.files[path] == sum, let _ = try? fm.copyItem(at: newer.appendingPathComponent(path), to: to) { continue }
            let data = try await get("game/" + path)
            guard SHA256.hash(data: data).map({ String(format: "%02x", $0) }).joined() == sum else { throw URLError(.cannotDecodeContentData) }
            try data.write(to: to)
        }
        try raw.write(to: stage.appendingPathComponent("files.json"))
        try? fm.removeItem(at: newer); try fm.moveItem(at: stage, to: newer)
        var u = newer; var k = URLResourceValues(); k.isExcludedFromBackup = true; try? u.setResourceValues(k)
    }
}

final class Files: NSObject, WKURLSchemeHandler {
    private let kinds = ["html": "text/html", "js": "text/javascript", "json": "application/json", "webp": "image/webp", "png": "image/png", "mp3": "audio/mpeg", "txt": "text/plain"]
    private var live = Set<ObjectIdentifier>()
    private let queue = DispatchQueue(label: "files", qos: .userInitiated, attributes: .concurrent)
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let id = ObjectIdentifier(task); live.insert(id)
        let roots = [Updates.shared.newer, Updates.shared.bundle]
        queue.async {
            var data: Data?
            for root in roots where data == nil { let f = root.appendingPathComponent(url.path).standardizedFileURL; if f.path.hasPrefix(root.path + "/") { data = try? Data(contentsOf: f, options: .mappedIfSafe) } }
            DispatchQueue.main.async {
                guard self.live.remove(id) != nil else { return }
                guard let data = data else { task.didFailWithError(URLError(.fileDoesNotExist)); return }
                let kind = self.kinds[url.pathExtension] ?? "application/octet-stream"
                let head = ["Content-Type": kind, "Content-Length": String(data.count), "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"]
                task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!)
                task.didReceive(data); task.didFinish()
            }
        }
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { live.remove(ObjectIdentifier(task)) }
}

final class Stage: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) { Updates.shared.opened() }
    private let files = Files()
    private var web: WKWebView!
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override func viewDidLoad() {
        super.viewDidLoad()
        Updates.shared.begin()
        view.backgroundColor = UIColor(red: 0.043, green: 0.063, blue: 0.125, alpha: 1)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(files, forURLScheme: "deadgrid")
        c.userContentController.add(self, name: "ready")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false; web.backgroundColor = view.backgroundColor
        web.scrollView.isScrollEnabled = false; web.scrollView.bounces = false; web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false; web.navigationDelegate = self
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "deadgrid://game/index.html")!))
    }
    override func viewDidAppear(_ animated: Bool) { super.viewDidAppear(animated); UIApplication.shared.isIdleTimerDisabled = true }
    // the phone can take the page's memory away while the app rests: begin again rather than stay black
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: URL(string: "deadgrid://game/index.html")!)) }
}

final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let w = UIWindow(frame: UIScreen.main.bounds); w.rootViewController = Stage(); w.makeKeyAndVisible(); window = w; return true
    }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(App.self))
