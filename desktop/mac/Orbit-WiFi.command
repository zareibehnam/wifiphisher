#!/bin/zsh
set -eu
cd "${0:A:h}"
VM="${ORBIT_VMX:-$HOME/Virtual Machines.localized/Kali Linux 2026.3 ARM64.vmwarevm/Kali Linux 2026.3 ARM64.vmx}"
VMRUN="/Applications/VMware Fusion.app/Contents/Library/vmrun"
[[ -f "$VM" && -x "$VMRUN" ]] || { echo "Check ORBIT_VMX and VMware Fusion."; exit 1; }
if [[ ! -x ./orbit-link || Link.swift -nt ./orbit-link ]]; then
  /usr/bin/swiftc Link.swift -o orbit-link
fi
echo 'Sharing current Mac Wi-Fi metrics with Kali every 5 seconds. Press Control-C to stop.'
while true; do
  sample=$(./orbit-link)
  payload=$(printf '%s' "$sample" | /usr/bin/base64 | tr -d '\n')
  "$VMRUN" -T fusion writeVariable "$VM" guestVar orbitlink "$payload"
  if [[ "${1:-}" == "--once" ]]; then break; fi
  sleep 5
done
