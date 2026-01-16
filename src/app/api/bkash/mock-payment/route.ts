// src/app/api/bkash/mock-payment/route.ts
// Mock bKash Payment Page for Development Testing
// Simulates the bKash checkout experience when real sandbox credentials are unavailable

import { NextRequest, NextResponse } from 'next/server';

/**
 * Mock bKash Payment Page
 * GET /api/bkash/mock-payment?paymentID=xxx&amount=xxx&invoice=xxx
 * 
 * This endpoint simulates the bKash payment page where users would:
 * 1. Enter their bKash wallet number
 * 2. Enter OTP
 * 3. Enter PIN
 * 
 * In mock mode, we skip these steps and show a simple confirmation page
 * 
 * Test Credentials:
 * - Wallet Number: 01770618575
 * - OTP: 123456
 * - PIN: 12121
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const paymentID = searchParams.get('paymentID');
  const amount = searchParams.get('amount');
  const invoice = searchParams.get('invoice');

  if (!paymentID) {
    return new NextResponse('Missing paymentID', { status: 400 });
  }

  const callbackBaseUrl = process.env.BKASH_CALLBACK_URL || 'http://localhost:3000/api/bkash/callback';
  const successUrl = `${callbackBaseUrl}?paymentID=${paymentID}&status=success`;
  const cancelUrl = `${callbackBaseUrl}?paymentID=${paymentID}&status=cancel`;
  // failUrl is available if needed for future failure simulation
  const _failUrl = `${callbackBaseUrl}?paymentID=${paymentID}&status=failure`;

  // Return an HTML page that simulates the bKash checkout
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>bKash Mock Payment</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    }
    body {
      background: linear-gradient(135deg, #e2146c 0%, #a4126a 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 16px;
      padding: 32px;
      max-width: 400px;
      width: 100%;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .logo {
      text-align: center;
      margin-bottom: 24px;
    }
    .logo h1 {
      color: #e2146c;
      font-size: 32px;
      font-weight: bold;
    }
    .logo span {
      color: #666;
      font-size: 12px;
      display: block;
      margin-top: 4px;
    }
    .mock-badge {
      background: #fef3cd;
      color: #856404;
      padding: 8px 16px;
      border-radius: 8px;
      text-align: center;
      margin-bottom: 20px;
      font-size: 12px;
      border: 1px solid #ffc107;
    }
    .amount-box {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      margin-bottom: 24px;
    }
    .amount-label {
      color: #666;
      font-size: 14px;
      margin-bottom: 8px;
    }
    .amount-value {
      color: #e2146c;
      font-size: 36px;
      font-weight: bold;
    }
    .amount-currency {
      color: #333;
      font-size: 18px;
      margin-left: 4px;
    }
    .invoice-number {
      color: #888;
      font-size: 12px;
      margin-top: 8px;
    }
    .form-group {
      margin-bottom: 16px;
    }
    .form-group label {
      display: block;
      color: #333;
      font-size: 14px;
      margin-bottom: 6px;
      font-weight: 500;
    }
    .form-group input {
      width: 100%;
      padding: 12px 16px;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 16px;
      transition: border-color 0.2s;
    }
    .form-group input:focus {
      outline: none;
      border-color: #e2146c;
    }
    .test-creds {
      background: #e3f2fd;
      border: 1px solid #2196f3;
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 20px;
      font-size: 12px;
    }
    .test-creds h4 {
      color: #1565c0;
      margin-bottom: 8px;
    }
    .test-creds p {
      color: #1976d2;
      margin: 4px 0;
    }
    .btn {
      width: 100%;
      padding: 14px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      margin-bottom: 12px;
      transition: transform 0.1s, box-shadow 0.2s;
    }
    .btn:hover {
      transform: translateY(-1px);
    }
    .btn:active {
      transform: translateY(0);
    }
    .btn-pay {
      background: #e2146c;
      color: white;
      box-shadow: 0 4px 15px rgba(226, 20, 108, 0.4);
    }
    .btn-pay:hover {
      background: #c9125e;
    }
    .btn-cancel {
      background: #f5f5f5;
      color: #666;
    }
    .btn-cancel:hover {
      background: #e0e0e0;
    }
    .footer {
      text-align: center;
      margin-top: 20px;
      color: #999;
      font-size: 11px;
    }
    .payment-id {
      color: #aaa;
      font-size: 10px;
      word-break: break-all;
      margin-top: 8px;
    }
    .loading {
      display: none;
      text-align: center;
      padding: 20px;
    }
    .loading.show {
      display: block;
    }
    .spinner {
      border: 3px solid #f3f3f3;
      border-top: 3px solid #e2146c;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto 16px;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .form-content {
      display: block;
    }
    .form-content.hide {
      display: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <h1>bKash</h1>
      <span>Mobile Financial Services</span>
    </div>
    
    <div class="mock-badge">
      ⚠️ MOCK MODE - Development Testing Only
    </div>
    
    <div class="amount-box">
      <div class="amount-label">Payment Amount</div>
      <div>
        <span class="amount-value">${amount || '0.00'}</span>
        <span class="amount-currency">BDT</span>
      </div>
      <div class="invoice-number">Invoice: ${invoice || 'N/A'}</div>
    </div>
    
    <div id="formContent" class="form-content">
      <div class="test-creds">
        <h4>🧪 Test Credentials</h4>
        <p><strong>Wallet:</strong> 01770618575</p>
        <p><strong>OTP:</strong> 123456</p>
        <p><strong>PIN:</strong> 12121</p>
      </div>
      
      <form id="paymentForm">
        <div class="form-group">
          <label>bKash Wallet Number</label>
          <input type="tel" id="wallet" placeholder="01XXXXXXXXX" value="01770618575" pattern="[0-9]{11}" required>
        </div>
        
        <div class="form-group">
          <label>OTP (Verification Code)</label>
          <input type="text" id="otp" placeholder="Enter 6-digit OTP" value="123456" pattern="[0-9]{6}" required>
        </div>
        
        <div class="form-group">
          <label>PIN</label>
          <input type="password" id="pin" placeholder="Enter your PIN" value="12121" pattern="[0-9]{5}" required>
        </div>
        
        <button type="submit" class="btn btn-pay">
          💳 Confirm Payment
        </button>
        
        <button type="button" class="btn btn-cancel" onclick="window.location.href='${cancelUrl}'">
          ✕ Cancel Payment
        </button>
      </form>
    </div>
    
    <div id="loading" class="loading">
      <div class="spinner"></div>
      <p>Processing your payment...</p>
    </div>
    
    <div class="footer">
      <p>Secured by bKash Payment Gateway</p>
      <p class="payment-id">Payment ID: ${paymentID}</p>
    </div>
  </div>
  
  <script>
    document.getElementById('paymentForm').addEventListener('submit', function(e) {
      e.preventDefault();
      
      const wallet = document.getElementById('wallet').value;
      const otp = document.getElementById('otp').value;
      const pin = document.getElementById('pin').value;
      
      // Validate test credentials
      if (wallet !== '01770618575' || otp !== '123456' || pin !== '12121') {
        alert('Invalid credentials!\\n\\nFor mock mode, use:\\n- Wallet: 01770618575\\n- OTP: 123456\\n- PIN: 12121');
        return;
      }
      
      // Show loading
      document.getElementById('formContent').classList.add('hide');
      document.getElementById('loading').classList.add('show');
      
      // Simulate payment processing delay
      setTimeout(function() {
        window.location.href = '${successUrl}';
      }, 2000);
    });
  </script>
</body>
</html>
`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html',
    },
  });
}
