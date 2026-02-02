/**
 * Manual Trigger for Abandoned Cart Detection
 * Run this to test abandoned cart detection without waiting for cron
 * 
 * Usage: node trigger-abandoned-detection.js
 */

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001';

async function triggerDetection() {
  console.log('🔍 Triggering abandoned cart detection...\n');
  
  try {
    const response = await fetch(`${BASE_URL}/api/cron/detect-abandoned`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // No auth header needed in development mode
      },
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Detection failed: ${error.error || response.statusText}`);
    }
    
    const result = await response.json();
    
    console.log('✅ Detection completed successfully!\n');
    console.log('📊 Results:');
    console.log(`   - Processed: ${result.processed} carts`);
    console.log(`   - Abandoned: ${result.abandoned} carts`);
    console.log(`   - Errors: ${result.errors}`);
    console.log(`   - Duration: ${result.durationMs}ms\n`);
    
    if (result.abandoned > 0) {
      console.log('🎉 Found abandoned carts! Check your dashboard.\n');
    } else if (result.processed > 0) {
      console.log('⏱️  Carts found but not yet abandoned (wait for timeout period).\n');
    } else {
      console.log('📭 No carts with CHECKOUT_INITIATED status found.\n');
      console.log('💡 Tips:');
      console.log('   1. Add items to cart');
      console.log('   2. Click "Checkout" (to trigger CHECKOUT_INITIATED)');
      console.log('   3. Go back without completing order');
      console.log('   4. Wait 11+ minutes (abandonment timeout)');
      console.log('   5. Run this script again\n');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

triggerDetection();
