const storeId = "codes69458c0f36077";
const storePassword = "codes69458c0f36077@ssl";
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
