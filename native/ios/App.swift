import UIKit
import WebKit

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
    static let arena = Bundle.main.url(forResource: "training", withExtension: "html")!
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
    private var practice = false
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
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-PracticeTest") {
            openGame(role: 3)
            checkArena(80)
            return
        }
        #endif
        openGame()
    }

    #if DEBUG
    // In a simulator test only, wait for the packaged engine to run a real
    // match. No account request, network dependency or live progress.
    private func checkArena(_ attempts: Int) {
        guard attempts > 0 else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
            guard let self else { return }
            let probe = """
            (() => {
              const stick = document.getElementById('stick')
              return !!stick && stick.getBoundingClientRect().width > 60 &&
                document.querySelectorAll('#skills button').length === 7 &&
                !document.getElementById('gameRecovery') && !document.getElementById('practiceLoading') &&
                typeof w !== 'undefined' && w?.mode === 'arena' && w.time > 1 &&
                me.c === 3 && !gl.isContextLost() && window.daggerTraining === true
            })()
            """
            self.web.evaluateJavaScript(probe) { result, _ in
                if result as? Bool == true {
                    let file = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("arena-ok")
                    try? "ok".write(to: file, atomically: true, encoding: .utf8)
                } else { self.checkArena(attempts - 1) }
            }
        }
    }
    #endif

    @objc private func pause() {
        shield.isHidden = false
        UIApplication.shared.isIdleTimerDisabled = false
        web.setAllMediaPlaybackSuspended(true, completionHandler: nil)
        web.evaluateJavaScript("window.dispatchEvent(new Event('blur'))")
    }

    @objc private func resume() {
        shield.isHidden = true
        web.setAllMediaPlaybackSuspended(false, completionHandler: nil)
        UIApplication.shared.isIdleTimerDisabled = practice || web.url?.path.hasPrefix("/game") == true
        if alertPending { showFailure() }
    }

    private func openGame(role: Int? = nil) {
        // Never carry a live socket or the login back stack into local practice.
        web?.navigationDelegate = nil
        web?.stopLoading()
        web?.removeFromSuperview()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        #if DEBUG
        config.websiteDataStore = .nonPersistent()
        #endif
        if role != nil { config.websiteDataStore = .nonPersistent() }
        config.applicationNameForUserAgent = "DaggerMobile/1"
        config.allowsInlineMediaPlayback = true
        config.userContentController.add(Impact(), name: "impact")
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
        practice = role != nil
        if let role {
            let url = URL(string: GameRoute.arena.absoluteString + "#" + String(role))!
            web.loadFileURL(url, allowingReadAccessTo: GameRoute.arena)
        } else {
            web.load(URLRequest(url: GameRoute.home, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 25))
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame == true, let url = action.request.url else { decisionHandler(.cancel); return }
        if practice {
            if url.isFileURL && url.standardizedFileURL.path == GameRoute.arena.path {
                decisionHandler(.allow); return
            }
            decisionHandler(.cancel)
            if url.fragment == "return" { openGame() }
            return
        }
        if GameRoute.permits(url) { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        if url.scheme == "https" && url.host == GameRoute.host && url.port == nil {
            if url.path == "/training.html" { openGame(role: min(3, max(0, Int(url.fragment ?? "") ?? 0))); return }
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
        UIApplication.shared.isIdleTimerDisabled = practice || webView.url?.path.hasPrefix("/game") == true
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
        let prompt = UIAlertController(title: "Dagger Online", message: tr ? "Oyun açılamadı. Yeniden dene veya çevrimdışı antrenmana gir." : "Could not load the game. Try again or practise offline.", preferredStyle: .alert)
        prompt.addAction(UIAlertAction(title: tr ? "Yeniden dene" : "Retry", style: .default) { [weak self] _ in self?.openGame() })
        prompt.addAction(UIAlertAction(title: tr ? "Çevrimdışı arena" : "Offline arena", style: .default) { [weak self] _ in self?.openGame(role: 0) })
        present(prompt,animated: true)
    }
}
