[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$port = 8080
$prefix = "http://localhost:$port/"
$root = if ($PSScriptRoot) { $PSScriptRoot } else { "C:\Users\Anand private\homer2" }

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host "ScholarFlow AI web server listening at: $prefix"

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
}

function Send-JsonResponse($response, $statusCode, $obj) {
    $response.StatusCode = $statusCode
    $response.ContentType = "application/json; charset=utf-8"
    $response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
    $json = $obj | ConvertTo-Json -Depth 12 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Normalize-Text($str) {
    if (-not $str) { return "" }
    return ([regex]::Replace($str.ToLower().Trim(), '[^a-z0-9\s]', '') -replace '\s+', ' ').Trim()
}

function Test-NearlyIdentical($front, $back) {
    $nf = Normalize-Text $front
    $nb = Normalize-Text $back
    if (-not $nf -or -not $nb) { return $true }
    if ($nf -eq $nb) { return $true }
    if ($nf.Length -ge 12 -and ($nb.Contains($nf) -or $nf.Contains($nb))) {
        $ratio = [Math]::Min($nf.Length, $nb.Length) / [double][Math]::Max($nf.Length, $nb.Length)
        if ($ratio -ge 0.8) { return $true }
    }
    $fWords = [System.Collections.Generic.HashSet[string]]::new([string[]]($nf -split ' ' | Where-Object { $_.Length -gt 2 }))
    $bWords = [System.Collections.Generic.HashSet[string]]::new([string[]]($nb -split ' ' | Where-Object { $_.Length -gt 2 }))
    if ($fWords.Count -gt 0 -and $bWords.Count -gt 0) {
        $inter = 0
        foreach ($w in $fWords) { if ($bWords.Contains($w)) { $inter++ } }
        $union = $fWords.Count + $bWords.Count - $inter
        if ($union -gt 0 -and ($inter / [double]$union) -ge 0.8) { return $true }
    }
    return $false
}

function Validate-FlashcardBatch($cards, $existingValid) {
    $valid = New-Object System.Collections.ArrayList
    $failures = New-Object System.Collections.ArrayList
    $seenFronts = [System.Collections.Generic.HashSet[string]]::new()
    $seenBacks = [System.Collections.Generic.HashSet[string]]::new()

    foreach ($ec in $existingValid) {
        [void]$valid.Add($ec)
        [void]$seenFronts.Add((Normalize-Text $ec.front))
        [void]$seenBacks.Add((Normalize-Text $ec.back))
    }

    $idx = 0
    foreach ($c in $cards) {
        $idx++
        $front = if ($c.front) { "$($c.front)".Trim() } else { "" }
        $back = if ($c.back) { "$($c.back)".Trim() } else { "" }
        $keyTerm = if ($c.keyTerm) { "$($c.keyTerm)".Trim() } else { "" }
        $diff = if ($c.difficulty) { "$($c.difficulty)".ToLower().Trim() } else { "medium" }
        if ($diff -notin @("easy", "medium", "hard")) { $diff = "medium" }
        $hint = if ($c.hint) { "$($c.hint)".Trim() } else { "" }

        if ([string]::IsNullOrWhiteSpace($front) -or $front.Length -lt 10) {
            [void]$failures.Add("Card #${idx}: front is empty or under 10 characters.")
            continue
        }
        if ([string]::IsNullOrWhiteSpace($back) -or $back.Length -lt 10) {
            [void]$failures.Add("Card #${idx}: back is empty or under 10 characters.")
            continue
        }
        if (Test-NearlyIdentical $front $back) {
            [void]$failures.Add("Card #${idx} ('$keyTerm'): front and back are nearly identical.")
            continue
        }
        $nf = Normalize-Text $front
        $nb = Normalize-Text $back
        if ($seenFronts.Contains($nf) -or $seenBacks.Contains($nb)) {
            [void]$failures.Add("Card #${idx} ('$keyTerm'): duplicate of another card.")
            continue
        }

        [void]$seenFronts.Add($nf)
        [void]$seenBacks.Add($nb)
        [void]$valid.Add(@{
            front      = $front
            back       = $back
            keyTerm    = $keyTerm
            difficulty = $diff
            hint       = $hint
        })
    }

    return @{ valid = $valid; failures = $failures }
}

function Invoke-GeminiFlashcards($apiKey, $systemPrompt, $userPrompt) {
    $schema = @{
        type = "OBJECT"
        properties = @{
            cards = @{
                type = "ARRAY"
                items = @{
                    type = "OBJECT"
                    properties = @{
                        front      = @{ type = "STRING" }
                        back       = @{ type = "STRING" }
                        keyTerm    = @{ type = "STRING" }
                        difficulty = @{ type = "STRING"; enum = @("easy", "medium", "hard") }
                        hint       = @{ type = "STRING" }
                    }
                    required = @("front", "back", "keyTerm", "difficulty", "hint")
                }
            }
        }
        required = @("cards")
    }

    $payload = @{
        systemInstruction = @{
            parts = @(@{ text = $systemPrompt })
        }
        contents = @(
            @{
                role  = "user"
                parts = @(@{ text = $userPrompt })
            }
        )
        generationConfig = @{
            responseMimeType = "application/json"
            responseSchema   = $schema
            maxOutputTokens  = 8192
            temperature      = 0.3
        }
    } | ConvertTo-Json -Depth 16 -Compress

    $models = @("gemini-3.6-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-2.5-flash")
    $lastErr = "No Gemini model responded."

    foreach ($m in $models) {
        try {
            $uri = "https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=$([Uri]::EscapeDataString($apiKey))"
            $resp = Invoke-RestMethod -Uri $uri -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) -TimeoutSec 45
            if ($resp.candidates -and $resp.candidates[0].content.parts) {
                $rawText = ($resp.candidates[0].content.parts | ForEach-Object { $_.text }) -join ""
                $clean = ($rawText.Trim() -replace '^```json\s*', '' -replace '```\s*$', '').Trim()
                $parsed = $clean | ConvertFrom-Json
                return @{ parsed = $parsed; rawText = $clean; model = $m }
            }
        } catch {
            $lastErr = "$m -> $($_.Exception.Message)"
            if ($_.Exception.Response) {
                try {
                    $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                    $errBody = $sr.ReadToEnd()
                    $lastErr = "$m -> $errBody"
                    if ($errBody -match "API_KEY_INVALID|API key not valid") { throw $lastErr }
                } catch {}
            }
        }
    }
    throw $lastErr
}

try {
    while ($listener.IsListening) {
        try {
            $context = $listener.GetContext()
            $request = $context.Request
            $response = $context.Response
        } catch {
            continue
        }

        try {
        $localPath = $request.Url.LocalPath

        # API Route: POST /api/flashcards
        if ($localPath -eq "/api/flashcards" -and $request.HttpMethod -eq "POST") {
            try {
                $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
                $bodyStr = $reader.ReadToEnd()
                $reqData = $bodyStr | ConvertFrom-Json

                $topic = if ($reqData.topic) { "$($reqData.topic)".Trim() } else { "" }
                $subject = if ($reqData.subject) { "$($reqData.subject)".Trim() } else { "General Studies" }
                $level = if ($reqData.level) { "$($reqData.level)".Trim() } else { "Intermediate" }
                $numCards = if ($reqData.numCards) { [int]$reqData.numCards } else { 8 }
                if ($numCards -lt 1) { $numCards = 5 }
                if ($numCards -gt 20) { $numCards = 20 }
                $keyTerms = @()
                if ($reqData.keyTerms) { $keyTerms = @($reqData.keyTerms | Where-Object { -not [string]::IsNullOrWhiteSpace("$_") }) }
                $assignmentContext = if ($reqData.assignmentContext) { "$($reqData.assignmentContext)".Trim() } else { "" }

                if ([string]::IsNullOrWhiteSpace($topic)) {
                    Send-JsonResponse $response 400 @{ error = "Topic is required to generate flashcards." }
                    $response.Close()
                    continue
                }

                # Prefer server env secret GEMINI_API_KEY; fall back to user-configured Settings header if present
                $apiKey = $env:GEMINI_API_KEY
                if ([string]::IsNullOrWhiteSpace($apiKey)) {
                    $apiKey = $request.Headers["X-Gemini-Key"]
                }
                if ([string]::IsNullOrWhiteSpace($apiKey)) {
                    Send-JsonResponse $response 503 @{ error = "GEMINI_API_KEY is not configured on the server or in Settings." }
                    $response.Close()
                    continue
                }

                $sysPrompt = "You are an expert $subject teacher creating $level flashcards. Use only accurate, verifiable facts. Each card tests ONE concept. STUDY NOTES & KEY TERMS Q&A DETECTION: Carefully inspect both the Key Terms and the Study Notes / Assignment Context for any explicit question-and-answer pairs (e.g., 'Q: ... A: ...', 'Question? Answer'), term-and-formula/definition pairs (e.g., 'Term = Answer', 'Term: Definition', 'Term - Answer', 'Term -> Explanation', or tab-separated pairs), or factual statements. Automatically identify which part is the QUESTION/PROMPT (front) and which part is the ANSWER/FORMULA/DEFINITION (back). Turn every student-provided pair into a flashcard keeping their exact intended answer on the back (if their answer is very short like 'NH4+' or '1944', lead the back with that exact answer formatted cleanly and add 1 concise sentence of context). Fronts are specific questions, never vague ('Define X' is allowed only for key vocabulary). Backs are 1-3 sentences with the key fact; for History include a specific date, person, or event; for Chemistry/formulas include the exact chemical formula and ion charge using clean Unicode subscripts/superscripts (e.g., NH₄⁺, SO₄²⁻, PO₄³⁻). NEVER spoil the answer (such as a formula, charge, or date) inside the front question or front keyTerm badge—keep keyTerm as the clean concept/ion name only. Provide a helpful clue in hint without giving away the exact answer. Cover every key term and note pair provided. Do not invent facts, quotes, or dates. If you are unsure of something, leave it out."

                $termsLine = if ($keyTerms.Count -gt 0) {
                    "Key terms you MUST cover (at least one dedicated card per term): $($keyTerms -join ', ')."
                } else {
                    "No specific key terms were provided. Choose the $numCards most important, exam-relevant key terms for this topic."
                }
                $ctxLine = if ($assignmentContext) { "`nAssignment / Notes Context: $assignmentContext" } else { "" }
                $userPrompt = "Generate exactly $numCards flashcards for Topic: `"$topic`" (Subject: $subject, Level: $level).`n$termsLine$ctxLine`nReturn JSON matching the required schema with front, back, keyTerm, difficulty ('easy'|'medium'|'hard'), and hint."

                $firstCall = Invoke-GeminiFlashcards $apiKey $sysPrompt $userPrompt
                $rawCards = if ($firstCall.parsed -and $firstCall.parsed.cards) { @($firstCall.parsed.cards) } else { @() }
                $val1 = Validate-FlashcardBatch $rawCards @()
                $validCards = $val1.valid
                $failures = $val1.failures
                $retried = $false

                # Single retry if fewer than numCards passed validation
                if ($validCards.Count -lt $numCards) {
                    $retried = $true
                    $needed = $numCards - $validCards.Count
                    $existingTerms = ($validCards | ForEach-Object { $_.keyTerm }) -join ", "
                    $failList = if ($failures.Count -gt 0) { $failures -join "; " } else { "Only $($validCards.Count) of $numCards cards were returned." }
                    $retryPrompt = "Generate $needed additional, distinct flashcards for Topic: `"$topic`" (Subject: $subject, Level: $level).`nPrevious attempt had these validation failures: $failList`nAlready covered terms (do NOT duplicate): $existingTerms.`n$termsLine$ctxLine`nMake sure every front and back is >= 10 characters, distinct from each other, and factually accurate."
                    try {
                        $secondCall = Invoke-GeminiFlashcards $apiKey $sysPrompt $retryPrompt
                        $retryCards = if ($secondCall.parsed -and $secondCall.parsed.cards) { @($secondCall.parsed.cards) } else { @() }
                        $val2 = Validate-FlashcardBatch $retryCards $validCards
                        $validCards = $val2.valid
                    } catch {
                        # Keep whatever valid cards we already collected
                    }
                }

                if ($validCards.Count -eq 0) {
                    Send-JsonResponse $response 502 @{ error = "Gemini returned no valid flashcards after validation and retry." }
                    $response.Close()
                    continue
                }

                $finalCards = @($validCards | Select-Object -First $numCards)
                Send-JsonResponse $response 200 @{
                    engine  = "Gemini"
                    model   = $firstCall.model
                    retried = $retried
                    cards   = $finalCards
                }
            } catch {
                Send-JsonResponse $response 502 @{ error = "Flashcard generation failed: $($_.Exception.Message)" }
            }
            $response.Close()
            continue
        }

        if ($localPath -eq "/" -or [string]::IsNullOrWhiteSpace($localPath)) {
            $localPath = "/index.html"
        }
        
        # Prevent path traversal
        $normalized = $localPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        $filePath = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($root, $normalized))

        if ($filePath.StartsWith($root) -and [System.IO.File]::Exists($filePath)) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $response.ContentType = $contentType
            $response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
            $response.Headers.Add("Pragma", "no-cache")
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.OutputStream.Write($msg, 0, $msg.Length)
        }
        } catch {
            # Ignore client disconnect / broken pipe exceptions so server stays alive
        } finally {
            try { $response.Close() } catch {}
        }
    }
} finally {
    $listener.Stop()
}
