# Klaveriuzent.EssentialUI.Blazor

[ESSENTIAL UI](https://klaveriuzent.github.io/ESSENTIAL_UI/) for Blazor: typed Razor components for
business apps (purchasing, approvals, monitoring). They render the ESSENTIAL UI Web Components
(`<eui-*>`), so they look and behave exactly like the React and plain-HTML versions.

- **Typed parameters**: enums for choices, `EventCallback<T>` events and nullable annotations, with XML docs for IntelliSense.
- **Every render mode**: static SSR, Server, WebAssembly and Auto. Data parameters are written as JSON attributes, so a static page needs no JavaScript interop.
- **Trimming and AOT**: no reflection; JSON goes through a source-generated serializer. The library is built with warnings as errors and with the trimming and AOT analyzers on.
- **Strict CSP**: the elements never build markup from strings or write style attributes.
- **Targets**: .NET 8 (LTS) and .NET 10.

## Install

The package is published to GitHub Packages:

```bash
dotnet nuget add source "https://nuget.pkg.github.com/klaveriuzent/index.json" --name klaveriuzent --username <github-user> --password <token-with-read:packages>
dotnet add package Klaveriuzent.EssentialUI.Blazor
```

In `_Imports.razor`:

```razor
@using EssentialUI.Blazor
```

In `App.razor` (or the host page), inside `<head>`:

```html
<link rel="stylesheet" href="_content/Klaveriuzent.EssentialUI.Blazor/style.css" />
<!-- only needed for pages rendered statically (no interactivity); interactive pages load it by themselves -->
<script type="module" src="_content/Klaveriuzent.EssentialUI.Blazor/essential-ui-wc.js"></script>
```

## Use

```razor
<EuiConfigProvider Theme="new() { Primary = &quot;#7c3aed&quot;, BorderRadius = 8 }">
    <EuiButton Type="ButtonType.Primary" Icon="plus" OnClick="Create">New request</EuiButton>
    <EuiButton HtmlType="ButtonHtmlType.Submit" Loading="saving">Save</EuiButton>
    <EuiButton Variant="ButtonVariant.Filled" Color="success" Class="w-full">Approve</EuiButton>
</EuiConfigProvider>

@code {
    bool saving;
    void Create() { /* ... */ }
}
```

- `Class` / `Style` go to the component's root part, and your classes win over the built-in ones for the same CSS property.
- `ClassNames` / `Styles` style the inner parts (for a button: `root`, `icon`, `label`, `spinner`). Every part also carries `data-slot="button-icon"` and so on, for your own CSS.
- Any other attribute (`id`, `aria-*`, `data-*`) passes through to the element.
- `EuiConfigProvider` sets the theme, the default props per component (`Components`) and the default size for everything inside it.

## Components

| Group | Components |
| --- | --- |
| Actions | `EuiButton` |
| Navigation | `EuiAnchor`, `EuiPagination` |
| Data display | `EuiTag`, `EuiCheckableTag`, `EuiBadge`, `EuiRibbon`, `EuiCard`, `EuiTabs` + `EuiTabPane`, `EuiTable<TItem>`, `EuiCodeBlock`, `EuiCompare`, `EuiTooltip`, `EuiEmpty` |
| Feedback | `EuiAlert`, `EuiModal`, `EuiDrawer`, `EuiSpin` (+ `IEuiMessages`) |
| Data entry | `EuiInput`, `EuiInputPassword`, `EuiInputSearch`, `EuiTextarea`, `EuiInputNumber`, `EuiCheckbox`, `EuiCheckboxGroup`, `EuiRadio`, `EuiRadioButton`, `EuiRadioGroup`, `EuiSwitch`, `EuiSelect<TOption>`, `EuiSelectOf<TOption, TValue>`, `EuiDatePicker`, `EuiRangePicker` |
| Business | `EuiChat`, `EuiConversations` |
| Layout | `EuiBackground` |
| Setup | `EuiConfigProvider` |

Conventions, the same for every component:

- **Choices are enums** (`TagVariant.Solid`, `TabsType.EditableCard`, `ModalVariant.Classic`, ...).
- **Named content** is a `RenderFragment` parameter rendered as a child with `slot="..."` (`TitleContent`, `Extra`, `Footer`, `Action`, ...). Plain text props stay `string` parameters (`Title`, `Message`, `Description`).
- **Two-way binding**: `@bind-Value`, `@bind-Values`, `@bind-Checked`, `@bind-ActiveKey`, `@bind-Collapsed`, `@bind-Open`, `@bind-SelectedRowKeys`, `@bind-Current`, `@bind-PageSize`. When a value is bound it is always written (an empty value too), so your state drives the element.
- **Events** are `EventCallback<T>` with small records (`TabsEditEventArgs`, `DateChangeEventArgs`, `TableChangeEventArgs`, `ModalCancelEventArgs`, ...).
- **Who acts on close / toggle**: elements that close or toggle by themselves (Tag, Alert, Card close; CheckableTag; Modal OK / cancel; Drawer close) do so only while you bind no matching callback. Once you bind it (`OnClose`, `CheckedChanged`, `OnOk`, `OnCancel`, `@bind-Open`), the element does nothing by itself and your state decides. This uses Blazor's prevent-default and only applies in interactive render modes; static HTML carries no event attributes.
- **Nested elements**: an element's own events stop at it, so a `change` from an `EuiSelect` inside an `EuiTabs` panel never reaches the tabs' `ActiveKeyChanged`.

### Tag, badge, alert

```razor
<EuiTag Color="success">Approved</EuiTag>
@foreach (var item in items)
{
    <EuiTag @key="item" Closable OnClose="() => items.Remove(item)">@item</EuiTag>
}
<EuiCheckableTag @bind-Checked="onlyOpen">Open orders only</EuiCheckableTag>

<EuiBadge Count="5"><EuiButton Icon="bell" AriaLabel="Notifications" /></EuiBadge>
<EuiBadge CountText="New" Color="success" />

@if (showBudget)
{
    <EuiAlert Type="AlertType.Warning" Message="Budget almost used up" Closable OnClose="() => showBudget = false">
        <DescriptionContent>Office chairs: 92% of the yearly budget.</DescriptionContent>
        <Action><EuiButton Size="EuiSize.Small">Details</EuiButton></Action>
    </EuiAlert>
}
```

Without `OnClose` the alert shrinks away by itself and `OnAfterClose` fires after the animation.

### Card and tabs

```razor
<EuiCard Title="Purchase request PR-0012" Variant="CardVariant.Outlined"
         Tools="[CardTool.Collapse, CardTool.Reload]" @bind-Collapsed="folded"
         OnReload="Reload" Loading="loading">
    <Extra><a href="/pr/12">Open</a></Extra>
    <ChildContent>Office chairs, 12 pcs, for CV Beta Mandiri.</ChildContent>
    <Actions>
        <EuiButton slot="actions" Type="ButtonType.Text">Approve</EuiButton>
        <EuiButton slot="actions" Type="ButtonType.Text" Danger>Reject</EuiButton>
    </Actions>
</EuiCard>

<EuiTabs Items="tabs" @bind-ActiveKey="active">
    <EuiTabPane Key="general">Requester, cost center, ...</EuiTabPane>
    <EuiTabPane Key="items">Office chairs, printer toner, ...</EuiTabPane>
</EuiTabs>

@code {
    bool folded, loading;
    string active = "general";
    TabItem[] tabs = [new("general", "General"), new("items", "Items") { Icon = "list" }];
}
```

- Each card action is its own element with `slot="actions"` (one cell each); do not wrap them.
- The reload tool's promise-based waiting is JavaScript only: set `Loading` while `OnReload` works.
- Tabs: the bar comes from `Items`; each `EuiTabPane` renders `<div slot="key">` with its content. Every panel stays in the page (inactive ones hidden), so fields keep their values and post with the form. `Type="TabsType.EditableCard"` with `OnEdit` adds and removes tabs.

### Fields

```razor
<EuiInput @bind-Value="vendor" Name="vendor" Placeholder="Vendor name" AllowClear />
<EuiInput @bind-Value="note" BindOn="FieldBindEvent.Change" />
<EuiInputPassword @bind-Value="password" Name="password" Required />
<EuiInputSearch EnterButtonText="Search" OnSearch="Find" Loading="searching" />
<EuiTextarea @bind-Value="remarks" AutoSize MinRows="2" MaxRows="6" />

<EuiSelect Options="vendors" @bind-Value="vendorId" Name="vendorId" AllowClear />
<EuiSelect Options="units" Multiple @bind-Values="chosenUnits" />

<EuiDatePicker @bind-Value="deliveryDate" Name="deliveryDate" Min="2026-01-01" />
<EuiRangePicker @bind-Value="period" Name="period" ShowPresets />

<EuiInputNumber @bind-Value="qty" Name="qty" Min="1" Max="99" />
<EuiCheckbox @bind-Checked="urgent" Name="urgent">Urgent</EuiCheckbox>
<EuiRadioGroup Options="deliveries" @bind-Value="delivery" Name="delivery" />
<EuiSwitch @bind-Checked="notify" Name="notify" AriaLabel="Email notifications" />

@code {
    string? vendor, note, password, remarks, vendorId, deliveryDate = "2026-03-15";
    IReadOnlyList<string> chosenUnits = [];
    DateRange? period;
    decimal? qty = 1;
    bool urgent, notify;
    string? delivery = "pickup";
    ChoiceOption[] deliveries = [new("pickup", "Pickup"), new("courier", "Courier")];
    SelectOption[] vendors = [new("alfa", "PT Alfa Jaya"), new("beta", "CV Beta Mandiri")];
    SelectOption[] units = [new("pcs", "Pieces"), SelectOption.Group("Packs", [new("box", "Box")])];
}
```

- Text fields update `@bind-Value` on every keystroke by default (`BindOn="FieldBindEvent.Change"` for blur / commit). A late server round trip never undoes newer typing; a different value set by your code (e.g. clearing the field) replaces the text. `OnInput`, `OnChange`, `OnPressEnter` and `OnSearch` are also there.
- Every field keeps a real form field inside (or hidden inputs), so a plain form post sends the value and `Required` works natively.
- Dates are strings as posted: `YYYY-MM-DD` (or `YYYY-MM`, `YYYY-Www`, `HH:mm` with `Picker`). A range is a `DateRange(Start, End)` and posts `name=START&name=END`.
- `EuiInputNumber` binds a `decimal?` (null when empty). `EuiCheckbox`, `EuiRadio` and `EuiSwitch` bind `@bind-Checked`; `EuiCheckboxGroup` binds an `IReadOnlyList<string>`, `EuiRadioGroup` a `string?`. Once bound, the element does not change by itself: your state decides. A switch with `Name` posts `Value` (default `true`) while on.
- `EuiSelect` with native `<option>` children (no `Options`) needs `TOption="SelectOption"`, as there is nothing to infer it from.
- Inside an `EditForm`, `@bind-Value` (and the select's `@bind-Values`) also names the field, as with the built-in inputs: a change validates it (`DataAnnotationsValidator` and others), and while the field has validation messages it shows `status="error"` (red border, `aria-invalid` on the inner input). `<ValidationMessage For="() => order.Vendor" />` works as usual.

```razor
<EditForm Model="order" OnValidSubmit="Save">
    <DataAnnotationsValidator />
    <EuiInput @bind-Value="order.Vendor" Placeholder="Vendor name" />
    <ValidationMessage For="() => order.Vendor" />
    <EuiDatePicker @bind-Value="order.DeliveryDate" />
    <EuiButton HtmlType="ButtonHtmlType.Submit" Type="ButtonType.Primary">Save</EuiButton>
</EditForm>
```

### Typed select values

`EuiSelect` values are text. `EuiSelectOf<TOption, TValue>` is the same select with typed values: an `int` id, a `Guid`, an enum, ...

```razor
<EuiSelectOf Options="vendors" @bind-Value="vendorId" Name="vendorId" AllowClear />
<EuiSelectOf Options="statuses" Multiple @bind-Values="chosenStatuses" />

@code {
    enum OrderStatus { Draft, Approved, Rejected }

    int? vendorId;
    IReadOnlyList<OrderStatus> chosenStatuses = [];
    SelectOption[] vendors = [new("12", "PT Alfa Jaya"), new("15", "CV Beta Mandiri")];
    SelectOption[] statuses = [new("Draft", "Draft"), new("Approved", "Approved"), new("Rejected", "Rejected")];
}
```

- Read and written without reflection (trim and AOT safe): `string`, `int`, `long`, `short`, `byte`, `decimal`, `double`, `Guid` and enums (by name, as `ToString()` writes them), and their nullable forms. Numbers use the invariant culture (`12.5`). Option values must be the same text; a JSON number in an option of your own type compares equal to its text.
- Other types: give `ParseValue` (throw `FormatException` for text it cannot read) and `FormatValue`.
- Use a nullable type (`int?`, `Guid?`) for "nothing chosen": with `int`, clearing sets `0`. A value from the browser that cannot be read is dropped.
- Inside an `EditForm`, `@bind-Value` / `@bind-Values` name the typed field, as with `EuiSelect`. All other parameters and events are the same as `EuiSelect` (`OnChange` gives the values as text, with your own option objects).

### Table and select with your own types

Data is written into the page as JSON through **source-generated** System.Text.Json, never reflection, so it is safe with trimming and AOT. Give the component your context's type info:

```razor
<EuiTable DataSource="rows" ItemTypeInfo="AppJson.Default.OrderRow" Columns="columns" RowKey="no"
          SelectionType="TableSelectionType.Checkbox" @bind-SelectedRowKeys="selected"
          OnRowClick="e => Open(e.Record)" />

@code {
    // a view model with only the shown fields
    public record OrderRow(string No, string Vendor, decimal Amount);

    IReadOnlyList<OrderRow> rows = [new("PO-001", "PT Alfa Jaya", 3000m), new("PO-002", "CV Beta Mandiri", 1250m)];
    IReadOnlyList<string> selected = [];
    TableColumn[] columns =
    [
        new("Number", "no") { Sorter = true },
        new("Vendor", "vendor") { Filters = [new("PT Alfa Jaya", "PT Alfa Jaya")] },
        new("Amount", "amount") { Align = ColumnAlign.Right },
    ];
}
```

```csharp
[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(OrderRow))]
public partial class AppJson : JsonSerializerContext { }
```

- `TableColumn.DataIndex` names the JSON property, so it follows your naming policy (camelCase above).
- `JsonObject` rows (and `SelectOption` / `JsonObject` options) need no type info. A custom type without it fails with a message that says what to pass.
- `EuiSelect<TOption>` works the same way (`Options` + `OptionTypeInfo`); with `Columns` it shows options as table rows.
- **Security**: every property of a row or option is written into the page, visible to anyone who opens it. Pass a view model with only the displayed fields; cost prices, internal notes and other sensitive fields must not be in it. Event details come from the browser and can be forged in Server / Auto mode, so the rows in `OnSelectionChange` / `OnRowClick` and the options in `EuiSelect.OnChange` are your own server-side objects, looked up by key / value (unknown keys are dropped), never the browser's copies.
- Sorting, filtering and paging run in the browser. Column render functions, custom sorters, `onRow` and similar JavaScript-only hooks are not available from .NET.
- **Templates**: `new TableColumn<OrderRow>("Vendor", "vendor") { CellTemplate = row => @<b>@row.Vendor</b> }` shows a template instead of the value, and `<ExpandedRowTemplate>Notes for @context.No</ExpandedRowTemplate>` makes rows expandable (`ExpandRowByClick`, `DefaultExpandedRowKeys`). They are rendered as `<div slot="cell-{key}-{column}">` / `<div slot="expanded-{key}">` only for the rows on the browser's current page (followed through its change events; while the table is sorted, for every filtered row). Rows need a `RowKey` field.
- `Summary` (`TableSummaryCell[]`, e.g. totals; `ColSpan` counts the selection / expand columns) and `SummaryContent` (one full-width cell) add summary rows; `Resizable` (or `TableColumn.Resizable`, `MinWidth`) lets users drag or arrow-key a column's edge.
- The rows and columns are turned into JSON on every render, so a list changed in place shows up by itself. For large lists whose parent re-renders often, set `CacheData="true"`: they are then turned into JSON only when a new `DataSource` or `Columns` object arrives. After adding, removing or replacing rows in the same list, assign a new list (`rows = [.. rows, row]`) or call `Refresh()` on the table (`@ref`).

### Modal and drawer

```razor
<EuiButton OnClick="() => open = true">Approve</EuiButton>
<EuiModal @bind-Open="open" Title="Approve request" OkText="Approve" OnOk="Approve" ConfirmLoading="saving">
    Approve purchase request PR-0012 for office chairs?
</EuiModal>

<EuiDrawer @bind-Open="details" Title="Vendor details" Size="DrawerSize.Large">
    <ExtraContent><EuiButton Type="ButtonType.Primary">Edit</EuiButton></ExtraContent>
    <ChildContent>CV Beta Mandiri, office chairs and printer toner.</ChildContent>
</EuiDrawer>

@code {
    bool open, saving, details;
    async Task Approve()
    {
        saving = true;
        await Orders.ApproveAsync("PR-0012");
        saving = false;
        open = false;
    }
}
```

- With `OnOk` bound, OK only calls it: you set `ConfirmLoading` while saving and close by setting `Open` to false. With only `@bind-Open`, OK closes.
- Cancel, ×, mask and Esc call `OnCancel(trigger)` and then close through `OpenChanged`; the drawer's `OnClose(trigger)` works the same.
- When the element closes by itself (no callbacks bound), the component follows it and raises `OpenChanged`. A one-way `Open="open"` works like any Blazor parameter: only a change of its value opens or closes it (false to true opens it), so re-renders of the page with `open` still true do not reopen a modal the user closed. To open it again, set `open` to false and then true, or use `@bind-Open`.
- The overlay renders into `<body>`: put the `<form>` inside the modal or drawer, not around it.

### Confirm and message dialogs from code

`IEuiDialogs` opens a confirm (OK and Cancel) or an info / success / warning / error dialog (OK) and waits for the answer. Register it once, then inject it; it works in interactive render modes (it runs through JavaScript), not while prerendering.

```csharp
// Program.cs
builder.Services.AddEssentialUI();
```

```razor
@inject IEuiDialogs Dialogs

<EuiButton Danger OnClick="Delete">Delete</EuiButton>

@code {
    async Task Delete()
    {
        if (!await Dialogs.ConfirmAsync("Delete PR-0012?", "The request and its items are removed.")) return;
        await Orders.DeleteAsync("PR-0012");
        await Dialogs.SuccessAsync("Deleted");
    }
}
```

- `ShowAsync(DialogType, DialogOptions)` takes the rest: `OkText`, `CancelText`, `OkDanger`, `OkCancel`, `Icon`, `Width`, `Variant`, `Keyboard`, `Class`. Texts are shown as text, never as HTML.
- A `CancellationToken` closes the dialog (and the call throws `OperationCanceledException`); when the session ends, its open dialogs close.

### Messages from code

`IEuiMessages` (registered by `AddEssentialUI()` too) shows a short notice at the top of the page without waiting for it.

```razor
@inject IEuiMessages Messages

@code {
    async Task Save()
    {
        var saving = await Messages.LoadingAsync("Saving PR-0012...", 0); // 0: stays until closed
        await Orders.SaveAsync("PR-0012");
        await saving.CloseAsync();
        await Messages.SuccessAsync("Saved");
    }
}
```

- `SuccessAsync`, `InfoAsync`, `WarningAsync`, `ErrorAsync` and `LoadingAsync` take the text and an optional duration in seconds (default 3). `ShowAsync(MessageType, MessageOptions)` also takes `Key` (a message with the same key is updated in place) and `Class`.
- The returned `EuiMessageHandle` has `CloseAsync()` and `Closed` (a task that completes when the message is gone). `DestroyAsync()` closes them all.

The element events are also available on raw tags as Blazor events (`@oneuichange`, `@oneuiclose`, ...) with `EuiEventArgs.Detail` holding the event data as JSON.

MIT License. Icon shapes from Lucide (ISC), see the repository's `THIRD_PARTY_NOTICES.md`.
