/**
 * Invoice PDF Template Component
 * 
 * Production-grade invoice template using @react-pdf/renderer
 * Includes all order details, tracking information, and branding
 */

import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from '@react-pdf/renderer';
import type { OrderStatus, PaymentStatus, PaymentMethod } from '@prisma/client';

// Register fonts (optional - using built-in Helvetica for now)
// You can register custom fonts here if needed using Font from @react-pdf/renderer

// Define styles
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff',
  },
  header: {
    marginBottom: 30,
  },
  companyName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#1a1a1a',
  },
  companyInfo: {
    fontSize: 9,
    color: '#666666',
    lineHeight: 1.4,
  },
  invoiceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#1a1a1a',
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metadataBlock: {
    flex: 1,
  },
  label: {
    fontSize: 9,
    color: '#666666',
    marginBottom: 4,
  },
  value: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
    paddingBottom: 5,
  },
  addressRow: {
    flexDirection: 'row',
    gap: 20,
  },
  addressBlock: {
    flex: 1,
  },
  addressTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#1a1a1a',
  },
  addressText: {
    fontSize: 9,
    lineHeight: 1.4,
    color: '#4a4a4a',
  },
  table: {
    marginTop: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    padding: 8,
    fontWeight: 'bold',
    fontSize: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#d5d5d5',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#efefef',
    fontSize: 9,
  },
  col1: { flex: 3 },
  col2: { flex: 2, textAlign: 'left' },
  col3: { flex: 1, textAlign: 'right' },
  col4: { flex: 1, textAlign: 'right' },
  col5: { flex: 1.5, textAlign: 'right' },
  summary: {
    marginTop: 20,
    marginLeft: 'auto',
    width: '40%',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    fontSize: 10,
  },
  summaryLabel: {
    color: '#666666',
  },
  summaryValue: {
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#1a1a1a',
    fontSize: 12,
  },
  totalLabel: {
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  totalValue: {
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 8,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 4,
  },
  badgePaid: {
    backgroundColor: '#dcfce7',
    color: '#166534',
  },
  badgePending: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  trackingInfo: {
    marginTop: 10,
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  trackingTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#1a1a1a',
  },
  trackingText: {
    fontSize: 9,
    lineHeight: 1.4,
    color: '#4a4a4a',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
  },
  footerText: {
    fontSize: 8,
    color: '#999999',
    textAlign: 'center',
    lineHeight: 1.4,
  },
  thankyou: {
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 20,
    color: '#1a1a1a',
  },
});

export interface InvoiceData {
  orderNumber: string;
  createdAt: Date | string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  store: {
    id: string;
    name: string;
    slug: string;
    email: string | null;
    address: string | null;
    phone: string | null;
  };
  customer: {
    id: string;
    email: string;
    phone: string | null;
    firstName: string;
    lastName: string;
  } | null;
  billingAddress: Record<string, unknown> | null;
  shippingAddress: Record<string, unknown> | null;
  items: Array<{
    productName: string;
    variantName: string | null;
    sku: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  subtotal: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  trackingNumber: string | null;
  trackingUrl: string | null;
  pathaoConsignmentId?: string | null;
  pathaoTrackingCode?: string | null;
  pathaoStatus?: string | null;
}

interface InvoiceTemplateProps {
  data: InvoiceData;
}

export const InvoiceTemplate: React.FC<InvoiceTemplateProps> = ({ data }) => {
  // Format currency
  const formatCurrency = (amount: number) => {
    return `৳${amount.toFixed(2)}`;
  };

  // Format date
  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Parse address
  const parseAddress = (addr: Record<string, unknown> | null) => {
    if (!addr) return null;
    return addr as {
      firstName?: string;
      lastName?: string;
      address?: string;
      address2?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
      phone?: string;
      email?: string;
    };
  };

  const billingAddr = parseAddress(data.billingAddress);
  const shippingAddr = parseAddress(data.shippingAddress);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.companyName}>{data.store.name}</Text>
          <Text style={styles.companyInfo}>
            {data.store.address && `${data.store.address}\n`}
            {data.store.phone && `Phone: ${data.store.phone}\n`}
            {data.store.email && `Email: ${data.store.email}`}
          </Text>
        </View>

        {/* Invoice Title */}
        <Text style={styles.invoiceTitle}>INVOICE</Text>

        {/* Metadata */}
        <View style={styles.metadataRow}>
          <View style={styles.metadataBlock}>
            <Text style={styles.label}>Invoice Number</Text>
            <Text style={styles.value}>{data.orderNumber}</Text>
          </View>
          <View style={styles.metadataBlock}>
            <Text style={styles.label}>Invoice Date</Text>
            <Text style={styles.value}>{formatDate(data.createdAt)}</Text>
          </View>
          <View style={styles.metadataBlock}>
            <Text style={styles.label}>Payment Status</Text>
            <View
              style={[
                styles.badge,
                data.paymentStatus === 'PAID' ? styles.badgePaid : styles.badgePending,
              ]}
            >
              <Text>{data.paymentStatus}</Text>
            </View>
          </View>
          <View style={styles.metadataBlock}>
            <Text style={styles.label}>Payment Method</Text>
            <Text style={styles.value}>{data.paymentMethod || 'N/A'}</Text>
          </View>
        </View>

        {/* Addresses */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Billing & Shipping Information</Text>
          <View style={styles.addressRow}>
            {/* Bill To */}
            <View style={styles.addressBlock}>
              <Text style={styles.addressTitle}>Bill To</Text>
              {data.customer ? (
                <Text style={styles.addressText}>
                  {`${data.customer.firstName} ${data.customer.lastName}\n`}
                  {data.customer.email && `${data.customer.email}\n`}
                  {data.customer.phone && `${data.customer.phone}\n`}
                  {billingAddr?.address && `${billingAddr.address}\n`}
                  {billingAddr?.address2 && `${billingAddr.address2}\n`}
                  {billingAddr?.city && billingAddr?.state && billingAddr?.postalCode &&
                    `${billingAddr.city}, ${billingAddr.state} ${billingAddr.postalCode}\n`}
                  {billingAddr?.country || ''}
                </Text>
              ) : billingAddr ? (
                <Text style={styles.addressText}>
                  {billingAddr.firstName && billingAddr.lastName &&
                    `${billingAddr.firstName} ${billingAddr.lastName}\n`}
                  {billingAddr.email && `${billingAddr.email}\n`}
                  {billingAddr.phone && `${billingAddr.phone}\n`}
                  {billingAddr.address && `${billingAddr.address}\n`}
                  {billingAddr.address2 && `${billingAddr.address2}\n`}
                  {billingAddr.city && billingAddr.state && billingAddr.postalCode &&
                    `${billingAddr.city}, ${billingAddr.state} ${billingAddr.postalCode}\n`}
                  {billingAddr.country || ''}
                </Text>
              ) : (
                <Text style={styles.addressText}>N/A</Text>
              )}
            </View>

            {/* Ship To */}
            <View style={styles.addressBlock}>
              <Text style={styles.addressTitle}>Ship To</Text>
              {shippingAddr ? (
                <Text style={styles.addressText}>
                  {shippingAddr.firstName && shippingAddr.lastName &&
                    `${shippingAddr.firstName} ${shippingAddr.lastName}\n`}
                  {shippingAddr.email && `${shippingAddr.email}\n`}
                  {shippingAddr.phone && `${shippingAddr.phone}\n`}
                  {shippingAddr.address && `${shippingAddr.address}\n`}
                  {shippingAddr.address2 && `${shippingAddr.address2}\n`}
                  {shippingAddr.city && shippingAddr.state && shippingAddr.postalCode &&
                    `${shippingAddr.city}, ${shippingAddr.state} ${shippingAddr.postalCode}\n`}
                  {shippingAddr.country || ''}
                </Text>
              ) : (
                <Text style={styles.addressText}>Same as billing address</Text>
              )}
            </View>
          </View>
        </View>

        {/* Items Table */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          <View style={styles.table}>
            {/* Table Header */}
            <View style={styles.tableHeader}>
              <Text style={styles.col1}>Product</Text>
              <Text style={styles.col2}>SKU</Text>
              <Text style={styles.col3}>Qty</Text>
              <Text style={styles.col4}>Price</Text>
              <Text style={styles.col5}>Total</Text>
            </View>

            {/* Table Rows */}
            {data.items.map((item, index) => (
              <View key={index} style={styles.tableRow}>
                <View style={styles.col1}>
                  <Text>{item.productName}</Text>
                  {item.variantName && (
                    <Text style={{ fontSize: 8, color: '#999999', marginTop: 2 }}>
                      {item.variantName}
                    </Text>
                  )}
                </View>
                <Text style={styles.col2}>{item.sku}</Text>
                <Text style={styles.col3}>{item.quantity}</Text>
                <Text style={styles.col4}>{formatCurrency(item.unitPrice)}</Text>
                <Text style={styles.col5}>{formatCurrency(item.lineTotal)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatCurrency(data.subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Shipping</Text>
            <Text style={styles.summaryValue}>{formatCurrency(data.shippingAmount)}</Text>
          </View>
          {data.taxAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tax</Text>
              <Text style={styles.summaryValue}>{formatCurrency(data.taxAmount)}</Text>
            </View>
          )}
          {data.discountAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Discount</Text>
              <Text style={{ ...styles.summaryValue, color: '#16a34a' }}>
                -{formatCurrency(data.discountAmount)}
              </Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(data.totalAmount)}</Text>
          </View>
        </View>

        {/* Tracking Information */}
        {(data.trackingNumber || data.pathaoTrackingCode || data.pathaoConsignmentId) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Shipment Tracking</Text>
            <View style={styles.trackingInfo}>
              <Text style={styles.trackingTitle}>📦 Tracking Information</Text>
              {data.trackingNumber && (
                <Text style={styles.trackingText}>
                  {`Tracking Number: ${data.trackingNumber}\n`}
                </Text>
              )}
              {data.trackingUrl && (
                <Text style={styles.trackingText}>{`Tracking URL: ${data.trackingUrl}\n`}</Text>
              )}
              {data.pathaoConsignmentId && (
                <Text style={styles.trackingText}>
                  {`Pathao Consignment ID: ${data.pathaoConsignmentId}\n`}
                </Text>
              )}
              {data.pathaoTrackingCode && (
                <Text style={styles.trackingText}>
                  {`Pathao Tracking Code: ${data.pathaoTrackingCode}\n`}
                </Text>
              )}
              {data.pathaoStatus && (
                <Text style={styles.trackingText}>{`Pathao Status: ${data.pathaoStatus}`}</Text>
              )}
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.thankyou}>Thank you for your business!</Text>
          <Text style={styles.footerText}>
            {`This is a computer-generated invoice.\n`}
            For any queries, please contact ${data.store.email || 'support'}.
          </Text>
        </View>
      </Page>
    </Document>
  );
};
