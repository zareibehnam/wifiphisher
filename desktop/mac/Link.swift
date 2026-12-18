import Foundation
import CoreWLAN

// Only aggregate metrics for the associated interface. No scans or identifiers.
struct Sample: Encodable {
    let time: Int
    var rssi: Int?
    var noise: Int?
    var rate: Double?
    var channel: Int?
    var band: String?
    var security: String?
}

func measure() -> Sample {
    var sample = Sample(time: Int(Date().timeIntervalSince1970))
    guard let wifi = CWWiFiClient.shared().interface(), wifi.powerOn(),
          let channel = wifi.wlanChannel() else { return sample }
    let signal = wifi.rssiValue()
    guard (-127 ... -1).contains(signal) else { return sample }
    sample.rssi = signal
    let noise = wifi.noiseMeasurement()
    if (-127 ... -1).contains(noise) { sample.noise = noise }
    let rate = wifi.transmitRate()
    if rate.isFinite && rate > 0 { sample.rate = rate }
    sample.channel = channel.channelNumber
    switch channel.channelBand {
    case .band2GHz: sample.band = "2.4"
    case .band5GHz: sample.band = "5"
    case .band6GHz: sample.band = "6"
    default: break
    }
    switch wifi.security() {
    case .none: sample.security = "Open"
    case .wpa2Personal, .wpa2Enterprise: sample.security = "WPA2"
    case .wpa3Personal, .wpa3Enterprise: sample.security = "WPA3"
    case .wpa3Transition: sample.security = "WPA2/WPA3"
    case .WEP, .dynamicWEP: sample.security = "WEP"
    case .wpaPersonal, .wpaEnterprise: sample.security = "WPA"
    default: break
    }
    return sample
}

let encoder = JSONEncoder()
encoder.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
print(String(decoding: try encoder.encode(measure()), as: UTF8.self))
