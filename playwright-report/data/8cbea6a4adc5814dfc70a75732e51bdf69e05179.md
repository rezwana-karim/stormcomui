# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - generic [ref=e5]: Welcome back
      - generic [ref=e6]: Choose your preferred sign in method
    - generic [ref=e7]:
      - generic [ref=e8]:
        - tablist [ref=e9]:
          - tab "Password" [selected] [ref=e10]
          - tab "Email Link" [ref=e11]
        - tabpanel "Password" [ref=e12]:
          - generic [ref=e13]:
            - generic [ref=e14]:
              - generic [ref=e15]: Email
              - textbox "Email" [ref=e16]:
                - /placeholder: you@example.com
            - generic [ref=e17]:
              - generic [ref=e18]:
                - generic [ref=e19]: Password
                - link "Forgot password?" [ref=e20] [cursor=pointer]:
                  - /url: /forgot-password
              - textbox "Password" [ref=e21]:
                - /placeholder: ••••••••
            - button "Sign In" [ref=e22]
      - paragraph [ref=e23]:
        - text: Don't have an account?
        - link "Sign up" [ref=e24] [cursor=pointer]:
          - /url: /signup
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e30] [cursor=pointer]:
    - img [ref=e31]
  - alert [ref=e34]
```