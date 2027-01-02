import UIKit
import WebKit
import StoreKit

@main
final class App: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Dagger", sessionRole: session.role)
        config.delegateClass = GameScene.self
        return config
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = ArenaController()
        self.window = window
        window.makeKeyAndVisible()
    }
}

enum GameRoute {
    #if DEBUG
    static let host = "knightarena.vercel.app"
    #else
    static let host = "daggeronline.com"
    #endif
    static let home = URL(string: "https://" + host + "/mobile.html")!
    static func permits(_ url: URL) -> Bool {
        guard url.scheme == "https", url.host == host, url.port == nil,
              url.user == nil, url.password == nil else { return false }
        return ["/mobile.html", "/game", "/game.html"].contains(url.path)
    }
}

final class Impact: NSObject, WKScriptMessageHandler {
    private let feedback = UIImpactFeedbackGenerator(style: .light)
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        feedback.impactOccurred(intensity: 0.55)
    }
}

final class ArenaController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var web: WKWebView!
    private let shield = UIView()
    private let loader = UIActivityIndicatorView(style: .large)
    private var alertPending = false
    private let tr = Locale.preferredLanguages.first?.hasPrefix("tr") == true

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.left,.right,.bottom] }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.028, green: 0.05, blue: 0.08, alpha: 1)
        shield.backgroundColor = view.backgroundColor
        shield.frame = view.bounds
        shield.autoresizingMask = [.flexibleWidth,.flexibleHeight]
        shield.isHidden = true
        view.addSubview(shield)
        loader.center = view.center
        loader.autoresizingMask = [.flexibleTopMargin,.flexibleBottomMargin,.flexibleLeftMargin,.flexibleRightMargin]
        loader.color = UIColor(red: 0.94, green: 0.79, blue: 0.5, alpha: 1)
        view.addSubview(loader)
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(pause), name: UIApplication.willResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(resume), name: UIApplication.didBecomeActiveNotification, object: nil)
        openGame()
    }

    @objc private func pause() {
        shield.isHidden = false
        UIApplication.shared.isIdleTimerDisabled = false
        web.setAllMediaPlaybackSuspended(true, completionHandler: nil)
        web.evaluateJavaScript("window.dispatchEvent(new Event('blur'))")
    }

    @objc private func resume() {
        shield.isHidden = true
        web.setAllMediaPlaybackSuspended(false, completionHandler: nil)
        UIApplication.shared.isIdleTimerDisabled = web.url?.path.hasPrefix("/game") == true
        if alertPending { showFailure() }
    }

    private func openGame() {
        web?.navigationDelegate = nil
        web?.stopLoading()
        web?.removeFromSuperview()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        #if DEBUG
        config.websiteDataStore = .nonPersistent()
        #endif
        // WebKit may only expose the bundle's development language.
        if let data = try? JSONEncoder().encode(Locale.preferredLanguages),
           let languages = String(data: data, encoding: .utf8) {
            config.userContentController.addUserScript(WKUserScript(
                source: "window.daggerLanguages = " + languages,
                injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        // Snapshot at WebView creation. Older builds use the shared adaptive fallback.
        let conserve = ProcessInfo.processInfo.isLowPowerModeEnabled ||
            ProcessInfo.processInfo.thermalState.rawValue >= ProcessInfo.ThermalState.serious.rawValue
        config.userContentController.addUserScript(WKUserScript(
            source: "window.daggerConserve = " + String(conserve),
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.applicationNameForUserAgent = "DaggerMobile/1"
        config.allowsInlineMediaPlayback = true
        config.userContentController.add(Impact(), name: "impact")
        config.userContentController.add(KPStore(), name: "kpStore")
        web = WKWebView(frame: view.bounds, configuration: config)
        web.isOpaque = false
        web.backgroundColor = view.backgroundColor
        web.scrollView.backgroundColor = view.backgroundColor
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.autoresizingMask = [.flexibleWidth,.flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsLinkPreview = false
        view.insertSubview(web, at: 0)
        loader.startAnimating()
        web.load(URLRequest(url: GameRoute.home, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 25))
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame == true, let url = action.request.url else { decisionHandler(.cancel); return }
        if GameRoute.permits(url) { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        if url.scheme == "https" && url.host == GameRoute.host && url.port == nil {
            if url.path == "/" { openGame(); return }
        }
        showFailure()
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if let http = response.response as? HTTPURLResponse, !(200...299).contains(http.statusCode) {
            decisionHandler(.cancel); showFailure(); return
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loader.stopAnimating()
        UIApplication.shared.isIdleTimerDisabled = webView.url?.path.hasPrefix("/game") == true
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { showFailure() }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard frame.isMainFrame, presentedViewController == nil else { completionHandler(false); return }
        let prompt = UIAlertController(title: "Dagger Online", message: message, preferredStyle: .alert)
        prompt.addAction(UIAlertAction(title: tr ? "Vazgeç" : "Cancel", style: .cancel) { _ in completionHandler(false) })
        prompt.addAction(UIAlertAction(title: tr ? "Onayla" : "Confirm", style: .default) { _ in completionHandler(true) })
        present(prompt, animated: true)
    }
    private func failed(_ error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { showFailure() }
    }
    private func showFailure() {
        loader.stopAnimating()
        alertPending = UIApplication.shared.applicationState != .active
        guard !alertPending, presentedViewController == nil else { return }
        let prompt = UIAlertController(title: "Dagger Online", message: tr ? "Oyun açılamadı. İnternet bağlantını kontrol et." : "Could not load the game. Check your internet connection.", preferredStyle: .alert)
        prompt.addAction(UIAlertAction(title: tr ? "Yeniden dene" : "Retry", style: .default) { [weak self] _ in self?.openGame() })
        present(prompt,animated: true)
    }
}

// Retain unfinished consumables until the authoritative ledger confirms delivery.
@MainActor
final class KPStore: NSObject, WKScriptMessageHandler {
    private let products = Set([1,5,10,20,50,100,500,1000].map { "com.daggeronline.game.kp" + String($0 * 1000) })
    weak var web: WKWebView?
    private var account: UUID?
    private var items = [String: Product]()
    private var unfinished = [String: Transaction]()
    private var updates: Task<Void,Never>?
    private var buying = false

    deinit { updates?.cancel() }

    private func reply(_ info: [String:Any], _ id: UUID) {
        guard account == id, let web, let url = web.url, GameRoute.permits(url), url.path.hasPrefix("/game") else { return }
        var fields = info
        fields["account"] = id.uuidString.lowercased()
        guard let data = try? JSONSerialization.data(withJSONObject: fields),
              let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.daggerStoreResult?.(" + json + ")")
    }
    private func forward(_ result: VerificationResult<Transaction>, _ id: UUID) {
        guard account == id, case .verified(let transaction) = result,
              transaction.appAccountToken == id, products.contains(transaction.productID) else { return }
        let key = String(transaction.id)
        unfinished[key] = transaction
        reply(["receipt":key], id)
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url, GameRoute.permits(url),
              url.path.hasPrefix("/game"), let body = message.body as? String, body.count < 1024,
              let packet = try? JSONDecoder().decode([String:String].self, from: Data(body.utf8)),
              let id = UUID(uuidString: packet["account"] ?? "") else { return }
        web = message.webView
        let op = packet["op"]
        if op == "restore" {
            account = id
            unfinished.removeAll()
            updates?.cancel()
            updates = Task { [weak self] in
                for await entry in Transaction.updates {
                    guard !Task.isCancelled else { return }
                    self?.forward(entry, id)
                }
            }
            Task { [weak self] in
                for await entry in Transaction.unfinished { self?.forward(entry, id) }
            }
            return
        }
        guard account == id else { return }
        if op == "finish", let key = packet["receipt"], let tx = unfinished.removeValue(forKey: key) {
            Task { await tx.finish() }
        } else if op == "list" {
            Task {
                do {
                    let result = try await Product.products(for: products).filter { $0.type == .consumable }
                    items = Dictionary(uniqueKeysWithValues: result.map { ($0.id, $0) })
                    reply(["prices":items.mapValues { $0.displayPrice }], id)
                } catch { reply(["status":"error"], id) }
            }
        } else if op == "buy", !buying, let sku = packet["sku"], let product = items[sku] {
            buying = true
            Task {
                defer { buying = false }
                do {
                    switch try await product.purchase(options: [.appAccountToken(id)]) {
                    case .success(let result):
                        if case .verified = result { forward(result, id) }
                        else { reply(["status":"error"], id) }
                    case .pending: reply(["status":"pending"], id)
                    case .userCancelled: reply(["status":"cancelled"], id)
                    @unknown default: reply(["status":"error"], id)
                    }
                } catch { reply(["status":"error"], id) }
            }
        }
    }
}
