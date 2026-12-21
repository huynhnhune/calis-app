import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MainViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

import AuthenticationServices

class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() { bridge?.registerPluginInstance(CalisNativePlugin()) }
}

@objc(CalisNativePlugin)
public class CalisNativePlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "CalisNativePlugin"
    public let jsName = "CalisNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "webAuth", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
    ]
    private var session: ASWebAuthenticationSession?

    @objc func webAuth(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw), let scheme = call.getString("callbackScheme") else {
            call.reject("bad arguments"); return
        }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] callback, error in
                self?.session = nil
                if let callback = callback { call.resolve(["url": callback.absoluteString]) }
                else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin { call.reject("sign-in cancelled", "CANCELLED") }
                else { call.reject(error?.localizedDescription ?? "sign-in failed") }
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = false
            self.session = session
            if !session.start() { self.session = nil; call.reject("sign-in could not start") }
        }
    }

    @objc func info(_ call: CAPPluginCall) {
        call.resolve(["apnsEnvironment": Bundle.main.object(forInfoDictionaryKey: "CalisApnsEnvironment") as? String ?? "production"])
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.webView?.window ?? ASPresentationAnchor()
    }
}
