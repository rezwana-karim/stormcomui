#!/usr/bin/env node

/**
 * Test NextAuth API endpoints
 * 
 * This script verifies that NextAuth routes are responding correctly
 * and not returning HTML when JSON is expected.
 */

const BASE_URL = process.env.NEXTAUTH_URL || 'http://localhost:3000';

async function testNextAuthEndpoint(path, description) {
  try {
    console.log(`\n🧪 Testing: ${description}`);
    console.log(`   URL: ${BASE_URL}${path}`);
    
    const response = await fetch(`${BASE_URL}${path}`, {
      headers: {
        'Accept': 'application/json',
      },
    });
    
    const contentType = response.headers.get('content-type');
    console.log(`   Status: ${response.status}`);
    console.log(`   Content-Type: ${contentType}`);
    
    // Check if response is JSON (not HTML)
    const isJson = contentType?.includes('application/json');
    const isHtml = contentType?.includes('text/html');
    
    if (isHtml) {
      console.log(`   ❌ FAIL: Received HTML instead of JSON`);
      const body = await response.text();
      console.log(`   Response preview: ${body.substring(0, 100)}...`);
      return false;
    }
    
    if (isJson) {
      const data = await response.json();
      console.log(`   ✅ PASS: Valid JSON response`);
      console.log(`   Response:`, JSON.stringify(data, null, 2).substring(0, 200));
      return true;
    }
    
    console.log(`   ⚠️  WARN: Unexpected content type`);
    return false;
    
  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}`);
    return false;
  }
}

async function runTests() {
  console.log('🚀 NextAuth API Endpoint Tests');
  console.log('================================');
  
  const tests = [
    ['/api/auth/csrf', 'CSRF Token Endpoint'],
    ['/api/auth/session', 'Session Endpoint'],
    ['/api/auth/providers', 'Providers Endpoint'],
  ];
  
  const results = [];
  
  for (const [path, description] of tests) {
    const passed = await testNextAuthEndpoint(path, description);
    results.push({ path, description, passed });
  }
  
  console.log('\n================================');
  console.log('📊 Test Summary');
  console.log('================================');
  
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  
  results.forEach(({ path: _path, description, passed }) => {
    console.log(`${passed ? '✅' : '❌'} ${description}`);
  });
  
  console.log(`\n${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('\n🎉 All tests passed! NextAuth is configured correctly.');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some tests failed. Check the output above.');
    process.exit(1);
  }
}

// Wait for server to be ready
console.log('⏳ Waiting 3 seconds for dev server to be ready...');
setTimeout(runTests, 3000);
