SELECT id, "orderNumber", "firstName", "lastName", "email", "totalAmount", "createdAt" 
FROM "Order" 
ORDER BY "createdAt" DESC 
LIMIT 3;