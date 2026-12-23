import Capacitor
import CoreHaptics
import UIKit

@objc(IberisDevicePlugin)
public final class IberisDevicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "IberisDevicePlugin"
    public let jsName = "IberisDevice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "power", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "playHaptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopHaptics", returnType: CAPPluginReturnPromise)
    ]

    private let haptics = DispatchQueue(label: "es.iberis.feedback", qos: .userInitiated)
    private let supported = CHHapticEngine.capabilitiesForHardware().supportsHaptics
    private var engine: CHHapticEngine?
    private var players: [String: CHHapticPatternPlayer] = [:]
    private var observers: [NSObjectProtocol] = []

    public override func load() {
        // La primera lectura activa las notificaciones térmicas de iOS.
        _ = ProcessInfo.processInfo.thermalState
        let center = NotificationCenter.default
        for name in [ProcessInfo.thermalStateDidChangeNotification, .NSProcessInfoPowerStateDidChange] {
            observers.append(center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                guard let self else { return }
                self.notifyListeners("powerChange", data: self.powerState())
            })
        }
        observers.append(center.addObserver(forName: UIApplication.willResignActiveNotification,
                                            object: nil, queue: .main) { [weak self] _ in
            self?.haptics.async { [weak self] in self?.releaseEngine() }
        })
    }

    deinit {
        for observer in observers { NotificationCenter.default.removeObserver(observer) }
        engine?.stop(completionHandler: nil)
    }

    private func powerState() -> [String: Any] {
        let info = ProcessInfo.processInfo
        let thermal: String
        switch info.thermalState {
        case .nominal: thermal = "nominal"
        case .fair: thermal = "fair"
        case .serious: thermal = "serious"
        case .critical: thermal = "critical"
        @unknown default: thermal = "fair"
        }
        return ["thermal": thermal, "lowPower": info.isLowPowerModeEnabled, "haptics": supported]
    }

    @objc func power(_ call: CAPPluginCall) {
        call.resolve(powerState())
    }

    // Los golpes son transitorios. Los resultados se distinguen por el
    // intervalo y la intensidad del segundo pulso, incluso sin sonido.
    private func pattern(_ kind: String) throws -> CHHapticPattern {
        func tap(_ intensity: Float, _ sharpness: Float, _ time: TimeInterval = 0) -> CHHapticEvent {
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: intensity),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: sharpness)
            ], relativeTime: time)
        }
        let events: [CHHapticEvent]
        switch kind {
        case "success": events = [tap(0.34, 0.45), tap(0.62, 0.77, 0.075)]
        case "warning": events = [tap(0.49, 0.46), tap(0.42, 0.42, 0.12)]
        case "error": events = [tap(0.68, 0.36), tap(0.38, 0.25, 0.095)]
        case "heavy": events = [tap(0.76, 0.32)]
        case "medium": events = [tap(0.51, 0.53)]
        default: events = [tap(0.26, 0.67)]
        }
        return try CHHapticPattern(events: events, parameters: [])
    }

    private func player(_ kind: String) throws -> CHHapticPatternPlayer {
        if let player = players[kind] { return player }
        let current: CHHapticEngine
        if let engine {
            current = engine
        } else {
            current = try CHHapticEngine()
            current.playsHapticsOnly = true
            current.isAutoShutdownEnabled = true
            current.resetHandler = { [weak self, weak current] in
                self?.haptics.async { [weak self, weak current] in
                    if self?.engine === current { self?.releaseEngine() }
                }
            }
            engine = current
        }
        let player = try current.makePlayer(with: pattern(kind))
        players[kind] = player
        return player
    }

    @objc func playHaptic(_ call: CAPPluginCall) {
        guard supported else { return call.unavailable() }
        let kind = call.getString("kind", "light")
        haptics.async {
            do {
                try self.player(kind).start(atTime: CHHapticTimeImmediate)
                call.resolve()
            } catch {
                self.releaseEngine()
                call.unavailable()
            }
        }
    }

    private func releaseEngine() {
        players.removeAll()
        engine?.stop(completionHandler: nil)
        engine = nil
    }

    @objc func stopHaptics(_ call: CAPPluginCall) {
        haptics.async {
            self.releaseEngine()
            call.resolve()
        }
    }
}
