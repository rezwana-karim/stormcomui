http://localhost:3000/store/demo-store
1.
## Error Type
Console Error

## Error Message
A tree hydrated but some attributes of the server rendered HTML didn't match the client properties. This won't be patched up. This can happen if a SSR-ed Client Component used:

- A server/client branch `if (typeof window !== 'undefined')`.
- Variable input such as `Date.now()` or `Math.random()` which changes each time it's called.
- Date formatting in a user's locale which doesn't match the server.
- External changing data without sending a snapshot of it along with the HTML.
- Invalid HTML tag nesting.

It can also happen if the client has a browser extension installed which messes with the HTML before React loaded.

https://react.dev/link/hydration-mismatch

  ...
    <StoreLayout>
      <div className="min-h-scre...">
        ...
          <NavigationMenuTrigger data-slot="navigation..." className="group inli...">
            <NavigationMenuCollectionItemSlot scope={undefined} value="radix-_R_1...">
              <NavigationMenuCollectionItemSlot.Slot data-radix-collection-item="" ref={function}>
                <NavigationMenuCollectionItemSlot.SlotClone data-radix-collection-item="" ref={function}>
                  <NavigationMenuCollectionItemSlot scope={undefined}>
                    <NavigationMenuCollectionItemSlot.Slot data-radix-collection-item="" ref={function}>
                      <NavigationMenuCollectionItemSlot.SlotClone data-radix-collection-item="" ref={function}>
                        <Primitive.button asChild={true} data-radix-collection-item="" ref={function} ...>
                          <Primitive.button.Slot data-radix-collection-item="" onKeyDown={function handleEvent} ...>
                            <Primitive.button.SlotClone data-radix-collection-item="" onKeyDown={function handleEvent} ...>
                              <Primitive.button id="radix-_R_1..." disabled={undefined} data-disabled={undefined} ...>
                                <button
+                                 id="radix-_R_16knebmplb_-trigger-radix-_R_1n6knebmplb_"
-                                 id="radix-_R_4mknebmplb_-trigger-radix-_R_6smknebmplb_"
                                  disabled={undefined}
                                  data-disabled={undefined}
                                  data-state="closed"
                                  aria-expanded={false}
+                                 aria-controls="radix-_R_16knebmplb_-content-radix-_R_1n6knebmplb_"
-                                 aria-controls="radix-_R_4mknebmplb_-content-radix-_R_6smknebmplb_"
                                  data-slot="navigation-menu-trigger"
                                  className="group inline-flex h-9 w-max items-center justify-center rounded-md bg-bac..."
                                  onPointerEnter={function handleEvent}
                                  onPointerMove={function handleEvent}
                                  onPointerLeave={function handleEvent}
                                  onClick={function handleEvent}
                                  onKeyDown={function}
                                  data-radix-collection-item=""
                                  ref={function}
                                >
        ...
          <InnerScrollAndFocusHandler segmentPath={[...]} focusAndScrollRef={{apply:false, ...}}>
            <ErrorBoundary errorComponent={undefined} errorStyles={undefined} errorScripts={undefined}>
              <LoadingBoundary name="demo-store/" loading={null}>
                <HTTPAccessFallbackBoundary notFound={undefined} forbidden={undefined} unauthorized={undefined}>
                  <RedirectBoundary>
                    <RedirectErrorBoundary router={{...}}>
                      <InnerLayoutRouter url="/store/dem..." tree={[...]} params={{slug:"demo..."}} ...>
                        <SegmentViewNode type="page" pagePath="store/[slu...">
                          <SegmentTrieNode>
                          <StoreHomePage>
                            <div className="min-h-screen">
                              <DiscountBanners>
                              <HeroSection config={{enabled:true, ...}} storeName="Demo Store" storeSlug="demo-store">
                                <section
                                  ref={{current:null}}
+                                 className="relative overflow-hidden min-h-[500px] bg-linear-to-br from-blue-50 via-i..."
-                                 className="jsx-62134e96002b2acf relative overflow-hidden min-h-[500px] bg-linear-to-..."
                                >
                                  <div
+                                   className="absolute inset-0 opacity-40"
-                                   className="jsx-62134e96002b2acf absolute inset-0 opacity-40"
                                    style={{backgroundImage:"url('data:..."}}
                                  >
                                  <div
+                                   className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl..."
-                                   className="jsx-62134e96002b2acf absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 ..."
                                  >
                                  <div
+                                   className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full bl..."
-                                   className="jsx-62134e96002b2acf absolute bottom-1/4 right-1/4 w-96 h-96 bg-seconda..."
                                  >
                                  <div
+                                   className="relative container mx-auto px-4 py-20 sm:py-28 lg:py-32 flex flex-col j..."
-                                   className="jsx-62134e96002b2acf relative container mx-auto px-4 py-20 sm:py-28 lg:..."
                                  >
                                    <div
+                                     className="max-w-3xl space-y-6 lg:space-y-8 mx-auto"
-                                     className="jsx-62134e96002b2acf max-w-3xl space-y-6 lg:space-y-8 mx-auto"
                                    >
                                      <div
+                                       className="transition-all duration-700 opacity-0 -translate-y-4"
-                                       className="jsx-62134e96002b2acf transition-all duration-700 opacity-0 -transla..."
                                      >
                                      <h1
+                                       className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tig..."
-                                       className="jsx-62134e96002b2acf text-4xl sm:text-5xl lg:text-6xl xl:text-7xl f..."
                                      >
                                      <p
+                                       className="text-lg sm:text-xl lg:text-2xl max-w-2xl transition-all duration-70..."
-                                       className="jsx-62134e96002b2acf text-lg sm:text-xl lg:text-2xl max-w-2xl trans..."
                                      >
+                                       Discover amazing products curated just for you
                                      <div
+                                       className="flex flex-col sm:flex-row gap-4 pt-2 transition-all duration-700 de..."
-                                       className="jsx-62134e96002b2acf flex flex-col sm:flex-row gap-4 pt-2 transitio..."
                                      >
                                      <div
+                                       className="flex flex-wrap items-center gap-6 pt-6 text-sm transition-all durat..."
-                                       className="jsx-62134e96002b2acf flex flex-wrap items-center gap-6 pt-6 text-sm..."
                                      >
                                        <div
+                                         className="flex items-center gap-2"
-                                         className="jsx-62134e96002b2acf flex items-center gap-2"
                                        >
                                          <div
+                                           className="flex -space-x-2"
-                                           className="jsx-62134e96002b2acf flex -space-x-2"
                                          >
                                            <div
+                                             className="w-8 h-8 rounded-full bg-primary/20 border-2 border-background..."
-                                             className="jsx-62134e96002b2acf w-8 h-8 rounded-full bg-primary/20 borde..."
                                            >
+                                             A
                                            <div
+                                             className="w-8 h-8 rounded-full bg-primary/20 border-2 border-background..."
-                                             className="jsx-62134e96002b2acf w-8 h-8 rounded-full bg-primary/20 borde..."
                                            >
+                                             B
                                            <div
+                                             className="w-8 h-8 rounded-full bg-primary/20 border-2 border-background..."
-                                             className="jsx-62134e96002b2acf w-8 h-8 rounded-full bg-primary/20 borde..."
                                            >
+                                             C
                                          <span
+                                           className="font-medium"
-                                           className="jsx-62134e96002b2acf font-medium"
                                          >
+                                           1,000+ Happy Customers
                                  ...
                              ...
                        ...
                      ...
            ...
        ...



    at button (<anonymous>:null:null)
    at NavigationMenuTrigger (file://F:/codestorm/codestorm/stormcom-ui/stormcom/.next/dev/static/chunks/src_4ab4d85e._.js:411:216)
    at StoreHeader (file://F:/codestorm/codestorm/stormcom-ui/stormcom/.next/dev/static/chunks/src_4ab4d85e._.js:1198:215)
    at StoreLayout (src\app\store\[slug]\layout.tsx:129:9)

## Code Frame
  127 |       <div className="min-h-screen flex flex-col">
  128 |         {/* Store Header with Navigation Menu */}
> 129 |         <StoreHeader
      |         ^
  130 |         store={{
  131 |           name: store.name,
  132 |           slug: store.slug,

Next.js version: 16.0.10 (Turbopack)
