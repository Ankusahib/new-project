rule Detect_Suspicious_Strings {
    meta:
        description = "Detects common suspicious strings in files"
        author = "ShadowTrace"
    strings:
        $s1 = "powershell" nocase
        $s2 = "cmd.exe" nocase
        $s3 = "net user" nocase
        $s4 = "temp" nocase
        $s5 = "download" nocase
    condition:
        2 of them
}

rule Detect_Crypto_Mining {
    meta:
        description = "Detects potential crypto mining strings"
    strings:
        $m1 = "stratum+tcp" nocase
        $m2 = "cryptonight" nocase
        $m3 = "minergate" nocase
    condition:
        any of them
}

rule Detect_EICAR {
    meta:
        description = "Detects EICAR test file"
    strings:
        $eicar = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    condition:
        $eicar
}
