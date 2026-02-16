/**
 * SSLCommerz Payment Gateway Test Script
 * 
 * WARNING: This script contains credentials and should NOT be committed to version control.
 * Load credentials from environment variables in production usage.
 */

// SECURITY: Load from environment variables instead of hardcoding
const storeId = process.env.SSLCOMMERZ_STORE_ID || 'your_store_id_here';
const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD || 'your_store_password_here';
const sessionAPI = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

const paymentData = {
  store_id: storeId,
  store_passwd: storePassword,
  total_amount: "29.00",
  currency: "BDT",
  tran_id: "TEST_" + Date.now(),
  success_url: "http://localhost:3000/api/subscriptions/sslcommerz/success",
  fail_url: "http://localhost:3000/api/subscriptions/sslcommerz/fail",
  cancel_url: "http://localhost:3000/api/subscriptions/sslcommerz/cancel",
  ipn_url: "http://localhost:3000/api/subscriptions/sslcommerz/ipn",
  cus_name: "Test User",
  cus_email: "test@example.com",
  cus_add1: "Bangladesh",
  cus_city: "Dhaka",
  cus_state: "Dhaka",
  cus_postcode: "1000",
  cus_country: "Bangladesh",
  cus_phone: "01700000000",
  shipping_method: "NO",
  num_of_item: "1",
  product_name: "Test Plan",
  product_category: "Subscription",
  product_profile: "non-physical-goods",
};

const params = new URLSearchParams(paymentData);

console.log("Testing SSLCommerz API...");
console.log("Store ID:", storeId);
console.log("API Endpoint:", sessionAPI);

try {
  const response = await fetch(sessionAPI, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    timeout: 10000,
  });

  console.log("\nResponse Status:", response.status);
  
  const text = await response.text();
  console.log("\nResponse Body (first 800 chars):", text.substring(0, 800));
  
  try {
    const json = JSON.parse(text);
    console.log("\nParsed JSON:");
    console.log(JSON.stringify(json, null, 2));
  } catch {
    console.log("\n(Not valid JSON)");
  }
} catch (error) {
  console.log("\nError:", error.message);
  console.log("Error code:", error.code);
}
