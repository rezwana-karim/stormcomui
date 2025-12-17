http://localhost:3000/dashboard/stores/cmj93zyd2000ffm1ggm28vll0/appearance
1. 
## Error Type
Console Error

## Error Message
In HTML, <div> cannot be a descendant of <p>.
This will cause a hydration error.

  ...
    <FocusScope asChild={true} loop={true} trapped={true} onMountAutoFocus={function handleEvent} ...>
      <Primitive.div tabIndex={-1} asChild={true} ref={function} ...>
        <Primitive.div.Slot tabIndex={-1} onKeyDown={function FocusScope.useCallback[handleKeyDown]} ref={function}>
          <Primitive.div.SlotClone tabIndex={-1} onKeyDown={function FocusScope.useCallback[handleKeyDown]} ...>
            <DismissableLayer role="alertdialog" id="radix-_R_1..." aria-describedby="radix-_R_1..." ...>
              <Primitive.div role="alertdialog" id="radix-_R_1..." aria-describedby="radix-_R_1..." ...>
                <div role="alertdialog" id="radix-_R_1..." aria-describedby="radix-_R_1..." ...>
                  <AlertDialogContent.Slottable>
                    <AlertDialogHeader>
                      <div data-slot="alert-dial..." className="flex flex-...">
                        <AlertDialogTitle>
                        <AlertDialogDescription>
                          <AlertDialogDescription data-slot="alert-dial..." className="text-muted...">
                            <DialogDescription __scopeDialog={{Dialog:[...]}} data-slot="alert-dial..." ...>
                              <Primitive.p id="radix-_R_1..." data-slot="alert-dial..." className="text-muted..." ...>
>                               <p
>                                 id="radix-_R_1qklritpesnebmplbH2_"
>                                 data-slot="alert-dialog-description"
>                                 className="text-muted-foreground text-sm"
>                                 ref={null}
>                               >
>                                 <div className="mt-2 p-2 bg-muted rounded text-sm">
                    ...
                  ...
    ...



    at div (<anonymous>:null:null)
    at AppearanceEditor (file://F:/codestorm/codestorm/stormcom-ui/stormcom/.next/dev/static/chunks/src_app_dashboard_stores_%5BstoreId%5D_appearance_appearance-editor_tsx_4765c5af._.js:1271:263)
    at StoreAppearancePage (src\app\dashboard\stores\[storeId]\appearance\page.tsx:140:21)

## Code Frame
  138 |                   {/* Appearance Editor */}
  139 |                   <Suspense fallback={<EditorSkeleton />}>
> 140 |                     <AppearanceEditor 
      |                     ^
  141 |                       storeId={store.id} 
  142 |                       storeName={store.name}
  143 |                       storeSlug={store.slug}

Next.js version: 16.0.10 (Turbopack)


2. 
## Error Type
Console Error

## Error Message
<p> cannot contain a nested <div>.
See this log for the ancestor stack trace.


    at p (<anonymous>:null:null)
    at AlertDialogDescription (file://F:/codestorm/codestorm/stormcom-ui/stormcom/.next/dev/static/chunks/src_components_ui_926f895c._.js:5627:216)
    at AppearanceEditor (file://F:/codestorm/codestorm/stormcom-ui/stormcom/.next/dev/static/chunks/src_app_dashboard_stores_%5BstoreId%5D_appearance_appearance-editor_tsx_4765c5af._.js:1268:235)
    at StoreAppearancePage (src\app\dashboard\stores\[storeId]\appearance\page.tsx:140:21)

## Code Frame
  138 |                   {/* Appearance Editor */}
  139 |                   <Suspense fallback={<EditorSkeleton />}>
> 140 |                     <AppearanceEditor 
      |                     ^
  141 |                       storeId={store.id} 
  142 |                       storeName={store.name}
  143 |                       storeSlug={store.slug}

Next.js version: 16.0.10 (Turbopack)
