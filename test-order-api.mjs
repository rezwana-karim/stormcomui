// Test order creation API
const testOrderData = {
  customer: {
    email: "test@example.com",
    firstName: "Test",
    lastName: "User",
    phone: "+8801712345678"
  },
  shippingAddress: {
    address: "123 Test Street",
    city: "Dhaka",
    state: "Dhaka",
   postalCode: "1200",
    country: "BD"
  },
  billingAddress: {
    address: "123 Test Street",
    city: "Dhaka",
    state: "Dhaka",
    postalCode: "1200",
    country: "BD"
  },
  items: [
    {
      productId: "cmladfltz000fkan004mq8tsk",
      quantity: 1,
      price: 100
    }
  ],
  subtotal: 100,
  taxAmount: 0,
  shippingAmount: 0,
  courierAmount: 60,
  deliveryLocation: "inside_dhaka",
  totalAmount: 160,
  paymentMethod: "CASH_ON_DELIVERY",
  shippingMethod: "STANDARD"
};

async function testOrderCreation() {
  console.log('🧪 Testing order creation API...\n');
  
  try {
    const response = await fetch('http://localhost:3000/api/store/demo-store/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testOrderData),
    });
    
    const data = await response.json();
    
    console.log(`Response Status: ${response.status} ${response.statusText}`);
    console.log('\nResponse Data:');
    console.log(JSON.stringify(data, null, 2));
    
    if (response.ok) {
      console.log('\n✅ Order created successfully!');
    } else {
      console.log('\n❌ Order creation failed');
      if (data.error) {
        console.log('Error:', data.error);
      }
      if (data.details) {
        console.log('Details:', data.details);
      }
    }
    
  } catch (error) {
    console.error('\n❌ Request failed:', error.message);
  }
}

testOrderCreation();
