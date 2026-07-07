rule Suspicious_Strings {
    meta:
        description = "Detects common suspicious strings often found in malware"
        author = "ShadowTrace"
        severity = "medium"
    strings:
        $s1 = "cmd.exe /c" ascii wide nocase
        $s2 = "powershell.exe -enc" ascii wide nocase
        $s3 = "WScript.Shell" ascii wide nocase
        $s4 = "Software\\Microsoft\\Windows\\CurrentVersion\\Run" ascii wide nocase
        $s5 = "CreateRemoteThread" ascii wide
        $s6 = "VirtualAllocEx" ascii wide
        $s7 = "http://" ascii wide
        $s8 = "https://" ascii wide
    condition:
        2 of them
}

rule Suspicious_MZ_Header {
    meta:
        description = "Detects Windows executables (MZ header)"
        author = "ShadowTrace"
        severity = "low"
    strings:
        $mz = "MZ"
    condition:
        $mz at 0
}
