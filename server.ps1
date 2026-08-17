$port = 8080
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Local dev server listening on http://localhost:$port/"

$root = "c:\Users\HP\Desktop\antigravity\b2b_sales_outreach"

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        # CORS Headers for API calls
        $response.Headers.Add("Access-Control-Allow-Origin", "*")
        $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
        $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 200
            $response.Close()
            continue
        }

        $path = $request.Url.LocalPath

        # REAL GMAIL SMTP SENDING API ENDPOINT
        if ($path -eq "/api/send-email" -and $request.HttpMethod -eq "POST") {
            try {
                $reader = New-Object System.IO.StreamReader($request.InputStream, $request.ContentEncoding)
                $jsonBody = $reader.ReadToEnd()
                $reader.Close()

                $data = $jsonBody | ConvertFrom-Json

                $toEmail = $data.to
                $subject = $data.subject
                $rawBody = $data.body
                $fromEmail = $data.fromEmail
                $senderName = $data.senderName
                $appPassword = $data.appPassword

                if ([string]::IsNullOrWhiteSpace($appPassword)) {
                    $resJson = @{
                        success = $false
                        error = "Google App Password required. Please generate a 16-character App Password at myaccount.google.com/apppasswords."
                    } | ConvertTo-Json
                } else {
                    $cleanPass = $appPassword.Replace(" ", "").Replace('"', "").Replace("'", "").Trim()
                    $smtpHost = if ($data.smtpHost) { $data.smtpHost } else { "smtp.gmail.com" }
                    $smtpPort = if ($data.smtpPort) { [int]$data.smtpPort } else { 587 }

                    $smtp = New-Object System.Net.Mail.SmtpClient($smtpHost, $smtpPort)
                    $smtp.EnableSsl = $true
                    $smtp.Credentials = New-Object System.Net.NetworkCredential($fromEmail, $cleanPass)

                    # CONVERT LINE BREAKS TO HTML <br> PARAGRAPHS FOR PERFECT GMAIL FORMATTING
                    $formattedBody = $rawBody
                    if (-not ($formattedBody.Contains("<br>") -or $formattedBody.Contains("<p>") -or $formattedBody.Contains("<div"))) {
                        $formattedBody = $formattedBody.Replace("`r`n", "`n").Replace("`n", "<br>")
                    }

                    # Wrap in clean email container font styling
                    $htmlContainer = "<div style='font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.6; color: #1e293b;'>$formattedBody</div>"

                    $mail = New-Object System.Net.Mail.MailMessage
                    $mail.From = New-Object System.Net.Mail.MailAddress($fromEmail, $senderName)
                    $mail.To.Add($toEmail)
                    $mail.Subject = $subject
                    $mail.Body = $htmlContainer
                    $mail.IsBodyHtml = $true

                    $smtp.Send($mail)

                    $resJson = @{
                        success = $true
                        message = "Real email dispatched over Gmail SMTP to $toEmail! Appears in your Gmail Sent folder."
                    } | ConvertTo-Json
                }
            } catch {
                $errMsg = $_.Exception.Message
                if ($errMsg -like "*5.7.0*" -or $errMsg -like "*Authentication Required*") {
                    $errMsg = "Google SMTP Auth Error (5.7.0): Please generate a 16-character Google App Password at myaccount.google.com/apppasswords (NOT your regular password)."
                }
                $resJson = @{
                    success = $false
                    error = $errMsg
                } | ConvertTo-Json
            }

            $bytes = [System.Text.Encoding]::UTF8.GetBytes($resJson)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            $response.Close()
            continue
        }

        # STATIC FILE SERVING
        if ($path -eq "/" -or [string]::IsNullOrWhiteSpace($path)) {
            $path = "/index.html"
        }

        $localPath = Join-Path $root ($path.TrimStart('/').Replace('/', '\'))

        if (Test-Path $localPath -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($localPath)
            
            $ext = [System.IO.Path]::GetExtension($localPath).ToLower()
            switch ($ext) {
                ".html" { $response.ContentType = "text/html; charset=utf-8" }
                ".css"  { $response.ContentType = "text/css; charset=utf-8" }
                ".js"   { $response.ContentType = "application/javascript; charset=utf-8" }
                ".svg"  { $response.ContentType = "image/svg+xml" }
                ".json" { $response.ContentType = "application/json" }
                ".png"  { $response.ContentType = "image/png" }
                default { $response.ContentType = "application/octet-stream" }
            }

            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.OutputStream.Write($msg, 0, $msg.Length)
        }
        $response.Close()
    } catch {
        # Error logging
    }
}
