# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e3]:
    - generic [ref=e5]:
      - button "Toggle Sidebar" [ref=e6]:
        - img
        - generic [ref=e7]: Toggle Sidebar
      - button "Acme Inc." [ref=e8]:
        - generic [ref=e9]: Acme Inc.
      - heading "Documents" [level=1] [ref=e10]
      - generic [ref=e11]:
        - generic [ref=e12]:
          - heading "Search" [level=2] [ref=e13]
          - paragraph [ref=e14]: Search products, categories, orders, and navigate to pages
        - button [ref=e15]:
          - img
    - generic [ref=e20]:
      - generic [ref=e22]:
        - heading "Analytics" [level=1] [ref=e23]
        - paragraph [ref=e24]: Track your business performance and growth
      - generic [ref=e25]:
        - generic [ref=e26]:
          - generic [ref=e27]: "Store:"
          - img [ref=e29]
        - paragraph [ref=e32]: Select a store to view analytics.
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e38] [cursor=pointer]:
    - img [ref=e39]
  - alert [ref=e42]
```