namespace EssentialUI.Blazor;

/// <summary>Size of buttons, fields, tabs and tables.</summary>
public enum EuiSize
{
    /// <summary>24 px high.</summary>
    Small,
    /// <summary>32 px high (the default for buttons and fields).</summary>
    Middle,
    /// <summary>40 px high.</summary>
    Large,
}

/// <summary>Kind of button (the older API; <see cref="ButtonVariant"/> + color is the newer one).</summary>
public enum ButtonType
{
    /// <summary>Plain outlined button.</summary>
    Default,
    /// <summary>Solid primary button, the main action.</summary>
    Primary,
    /// <summary>Dashed border.</summary>
    Dashed,
    /// <summary>No border or background.</summary>
    Text,
    /// <summary>Looks like a link.</summary>
    Link,
}

/// <summary>Look of a button; wins over <see cref="ButtonType"/> when given.</summary>
public enum ButtonVariant
{
    /// <summary>Filled with the color.</summary>
    Solid,
    /// <summary>Border in the color.</summary>
    Outlined,
    /// <summary>Dashed border in the color.</summary>
    Dashed,
    /// <summary>Soft tinted background without a border.</summary>
    Filled,
    /// <summary>Text only.</summary>
    Text,
    /// <summary>Link look.</summary>
    Link,
}

/// <summary>Shape of a button.</summary>
public enum ButtonShape
{
    /// <summary>Rounded corners.</summary>
    Default,
    /// <summary>Circle (for icon-only buttons).</summary>
    Circle,
    /// <summary>Pill shape.</summary>
    Round,
}

/// <summary>Which way the fill of a press-and-hold button grows.</summary>
public enum HoldDirection
{
    /// <summary>Toward the right edge.</summary>
    Right,
    /// <summary>Toward the left edge.</summary>
    Left,
    /// <summary>Toward the top edge.</summary>
    Up,
    /// <summary>Toward the bottom edge.</summary>
    Down,
    /// <summary>Out from the middle.</summary>
    Center,
}

/// <summary>What a press-and-hold button does when let go early.</summary>
public enum HoldRelease
{
    /// <summary>The fill runs back to empty quickly.</summary>
    Reset,
    /// <summary>The fill stays; the next press goes on from there.</summary>
    Pause,
    /// <summary>The fill runs back at the holding speed.</summary>
    Drain,
}

/// <summary>Native type of the inner button.</summary>
public enum ButtonHtmlType
{
    /// <summary>Does nothing by itself.</summary>
    Button,
    /// <summary>Submits its form.</summary>
    Submit,
    /// <summary>Resets its form.</summary>
    Reset,
}

/// <summary>Look of a tag.</summary>
public enum TagVariant
{
    /// <summary>Soft tinted background.</summary>
    Filled,
    /// <summary>Border in the color.</summary>
    Outlined,
    /// <summary>Filled with the color.</summary>
    Solid,
    /// <summary>A colored dot before the text.</summary>
    Dot,
}

/// <summary>Shape of a tag.</summary>
public enum TagShape
{
    /// <summary>Rounded corners.</summary>
    Default,
    /// <summary>Pill shape.</summary>
    Round,
}

/// <summary>Kind of alert.</summary>
public enum AlertType
{
    /// <summary>Green, something went well.</summary>
    Success,
    /// <summary>Blue, for information.</summary>
    Info,
    /// <summary>Yellow, needs attention.</summary>
    Warning,
    /// <summary>Red, something went wrong.</summary>
    Error,
}

/// <summary>Look of an alert.</summary>
public enum AlertVariant
{
    /// <summary>Colored bar on the start side.</summary>
    Accent,
    /// <summary>Soft tinted background.</summary>
    Soft,
    /// <summary>Filled with the color.</summary>
    Solid,
}

/// <summary>Look of a card.</summary>
public enum CardVariant
{
    /// <summary>Shadow, no border.</summary>
    Elevated,
    /// <summary>Border, no shadow.</summary>
    Outlined,
    /// <summary>Neither border nor shadow.</summary>
    Borderless,
    /// <summary>Tinted header.</summary>
    Filled,
    /// <summary>Colored top line.</summary>
    Accent,
}

/// <summary>Size of a card.</summary>
public enum CardSize
{
    /// <summary>Normal paddings.</summary>
    Default,
    /// <summary>Smaller paddings.</summary>
    Small,
}

/// <summary>A tool button in the card header.</summary>
public enum CardTool
{
    /// <summary>Folds and unfolds the body.</summary>
    Collapse,
    /// <summary>Fills the window like a dialog.</summary>
    Maximize,
    /// <summary>Fires the reload event.</summary>
    Reload,
    /// <summary>Removes the card.</summary>
    Close,
}

/// <summary>Look of the tab bar.</summary>
public enum TabsType
{
    /// <summary>Pills (the default).</summary>
    Pills,
    /// <summary>Underlined tabs.</summary>
    Line,
    /// <summary>Card tabs.</summary>
    Card,
    /// <summary>Card tabs with add (+) and close (×) buttons.</summary>
    EditableCard,
    /// <summary>Segmented control.</summary>
    Segmented,
}

/// <summary>Side of the tab bar.</summary>
public enum TabPosition
{
    /// <summary>Above the panels (the default).</summary>
    Top,
    /// <summary>Left of the panels.</summary>
    Left,
    /// <summary>Right of the panels.</summary>
    Right,
    /// <summary>Below the panels.</summary>
    Bottom,
}

/// <summary>Where the active-tab indicator sits along the tab.</summary>
public enum TabsIndicatorAlign
{
    /// <summary>At the start.</summary>
    Start,
    /// <summary>Centered.</summary>
    Center,
    /// <summary>At the end.</summary>
    End,
}

/// <summary>What the date picker picks.</summary>
public enum DatePickerMode
{
    /// <summary>A day, 'YYYY-MM-DD' (the default).</summary>
    Date,
    /// <summary>A week, 'YYYY-Www'.</summary>
    Week,
    /// <summary>A month, 'YYYY-MM'.</summary>
    Month,
    /// <summary>A time, 'HH:mm'.</summary>
    Time,
}

/// <summary>Validation status of a field.</summary>
public enum FieldStatus
{
    /// <summary>Red border.</summary>
    Error,
    /// <summary>Yellow border.</summary>
    Warning,
}

/// <summary>Look of a field.</summary>
public enum FieldVariant
{
    /// <summary>Border (the default).</summary>
    Outlined,
    /// <summary>Tinted background.</summary>
    Filled,
    /// <summary>No border.</summary>
    Borderless,
    /// <summary>Bottom line only.</summary>
    Underlined,
}

/// <summary>Built-in quick ranges of the range picker.</summary>
public enum RangePresetName
{
    /// <summary>Today.</summary>
    Today,
    /// <summary>Yesterday.</summary>
    Yesterday,
    /// <summary>The last 7 days.</summary>
    Last7Days,
    /// <summary>The last 30 days.</summary>
    Last30Days,
    /// <summary>This week.</summary>
    ThisWeek,
    /// <summary>Last week.</summary>
    LastWeek,
    /// <summary>This month.</summary>
    ThisMonth,
    /// <summary>Last month.</summary>
    LastMonth,
    /// <summary>This quarter.</summary>
    ThisQuarter,
    /// <summary>Last quarter.</summary>
    LastQuarter,
    /// <summary>This year.</summary>
    ThisYear,
    /// <summary>Last year.</summary>
    LastYear,
}

/// <summary>Look of a table.</summary>
public enum TableVariant
{
    /// <summary>Tinted header (the default).</summary>
    Filled,
    /// <summary>Plain header.</summary>
    Clean,
}

/// <summary>Text alignment of a column.</summary>
public enum ColumnAlign
{
    /// <summary>Left.</summary>
    Left,
    /// <summary>Center.</summary>
    Center,
    /// <summary>Right (amounts).</summary>
    Right,
}

/// <summary>Side a column sticks to while scrolling sideways.</summary>
public enum ColumnFixed
{
    /// <summary>Sticks to the left.</summary>
    Left,
    /// <summary>Sticks to the right.</summary>
    Right,
}

/// <summary>Sort direction.</summary>
public enum SortOrder
{
    /// <summary>Smallest first.</summary>
    Ascend,
    /// <summary>Largest first.</summary>
    Descend,
}

/// <summary>Kind of row selection.</summary>
public enum TableSelectionType
{
    /// <summary>Several rows, with checkboxes.</summary>
    Checkbox,
    /// <summary>One row, with radio buttons.</summary>
    Radio,
}

/// <summary>File format of <see cref="EuiTable{TItem}.ExportAsync"/>.</summary>
public enum TableExportFormat
{
    /// <summary>Comma-separated text (UTF-8 with a byte order mark, so spreadsheet apps read accents correctly).</summary>
    Csv,
    /// <summary>An Excel workbook (.xlsx).</summary>
    Xlsx,
}

/// <summary>Look of the pager.</summary>
public enum PaginationVariant
{
    /// <summary>Bordered page buttons.</summary>
    Outlined,
    /// <summary>Pill page buttons.</summary>
    Pills,
    /// <summary>Previous / next with "page of" text.</summary>
    Minimal,
}

/// <summary>Size of the pager.</summary>
public enum PaginationSize
{
    /// <summary>Normal.</summary>
    Default,
    /// <summary>Smaller.</summary>
    Small,
}

/// <summary>Horizontal place of the pager.</summary>
public enum PaginationAlign
{
    /// <summary>At the start.</summary>
    Start,
    /// <summary>Centered.</summary>
    Center,
    /// <summary>At the end (the default).</summary>
    End,
}

/// <summary>Layout of a modal.</summary>
public enum ModalVariant
{
    /// <summary>Header, body and footer separated by lines (the default).</summary>
    Sectioned,
    /// <summary>One plain panel.</summary>
    Classic,
}

/// <summary>Kind of a dialog of <see cref="IEuiDialogs"/>: its icon and buttons.</summary>
public enum DialogType
{
    /// <summary>A question with OK and Cancel.</summary>
    Confirm,
    /// <summary>Information, OK only.</summary>
    Info,
    /// <summary>Something went well, OK only.</summary>
    Success,
    /// <summary>A warning, OK only.</summary>
    Warning,
    /// <summary>Something went wrong, OK only.</summary>
    Error,
}

/// <summary>What asked the modal to close.</summary>
public enum ModalCancelTrigger
{
    /// <summary>The Cancel button.</summary>
    Cancel,
    /// <summary>The × button.</summary>
    Close,
    /// <summary>A click on the mask.</summary>
    Mask,
    /// <summary>The Esc key.</summary>
    Escape,
}

/// <summary>Side a drawer slides in from.</summary>
public enum DrawerPlacement
{
    /// <summary>Right (the default).</summary>
    Right,
    /// <summary>Left.</summary>
    Left,
    /// <summary>Top.</summary>
    Top,
    /// <summary>Bottom.</summary>
    Bottom,
}

/// <summary>Size of a drawer.</summary>
public enum DrawerSize
{
    /// <summary>378 px.</summary>
    Default,
    /// <summary>736 px.</summary>
    Large,
}

/// <summary>What asked the drawer to close.</summary>
public enum DrawerCloseTrigger
{
    /// <summary>The × button.</summary>
    Close,
    /// <summary>A click on the mask.</summary>
    Mask,
    /// <summary>The Esc key.</summary>
    Escape,
}

/// <summary>What the + or × of an editable tab bar asked for.</summary>
public enum TabsEditAction
{
    /// <summary>The + button: add a tab.</summary>
    Add,
    /// <summary>The × of a tab: remove it.</summary>
    Remove,
}

/// <summary>Corner of <see cref="EuiRibbon"/>.</summary>
public enum RibbonPlacement
{
    /// <summary>The end corner (right in left-to-right pages).</summary>
    End,
    /// <summary>The start corner (left in left-to-right pages).</summary>
    Start,
}

/// <summary>Layout of <see cref="EuiCompare"/>.</summary>
public enum CompareLayout
{
    /// <summary>Before on the left, after on the right; the divider moves sideways.</summary>
    Horizontal,
    /// <summary>Before on top, after below; the divider moves up and down.</summary>
    Vertical,
}

/// <summary>How the divider of <see cref="EuiCompare"/> moves.</summary>
public enum CompareTrigger
{
    /// <summary>By dragging its handle (or the keyboard); the content stays usable.</summary>
    Drag,
    /// <summary>It follows the pointer over the area.</summary>
    Hover,
}

/// <summary>Layout of <see cref="EuiAnchor"/>.</summary>
public enum AnchorDirection
{
    /// <summary>A list with a rail on the left, beside the content.</summary>
    Vertical,
    /// <summary>A row of links above the content.</summary>
    Horizontal,
}

/// <summary>Look of <see cref="EuiCodeBlock"/>.</summary>
public enum CodeBlockVariant
{
    /// <summary>A dark panel in both page themes.</summary>
    Dark,
    /// <summary>The page surface; dark in dark mode.</summary>
    Light,
}

/// <summary>Kind of <see cref="EuiBackground"/>.</summary>
public enum BackgroundVariant
{
    /// <summary>A dot pattern.</summary>
    Dots,
    /// <summary>Grid lines.</summary>
    Grid,
    /// <summary>Thin diagonal lines.</summary>
    Lines,
    /// <summary>Small plus signs, like blueprint paper.</summary>
    Plus,
    /// <summary>Soft wavy lines.</summary>
    Waves,
    /// <summary>Small stars (twinkle when animated).</summary>
    Stars,
    /// <summary>A linear gradient of the colors.</summary>
    Gradient,
    /// <summary>A wide glow from the top (breathes when animated).</summary>
    Spotlight,
    /// <summary>Soft color spots.</summary>
    Mesh,
    /// <summary>Blurred color spots (sway when animated).</summary>
    Aurora,
}

/// <summary>Where an <see cref="EuiBackground"/> fades out.</summary>
public enum BackgroundFade
{
    /// <summary>No fade.</summary>
    None,
    /// <summary>Fades out toward the top.</summary>
    Top,
    /// <summary>Fades out toward the bottom.</summary>
    Bottom,
    /// <summary>Visible in the middle, fading out to the edges.</summary>
    Edges,
    /// <summary>Clear in the middle (behind the content), visible at the edges.</summary>
    Center,
}

/// <summary>Delivery state of one of your messages in <see cref="EuiChat"/>.</summary>
public enum ChatMessageStatus
{
    /// <summary>On its way (a clock).</summary>
    Sending,
    /// <summary>The server has it (one tick).</summary>
    Sent,
    /// <summary>It reached the other side (two ticks).</summary>
    Delivered,
    /// <summary>The other side read it (two colored ticks).</summary>
    Read,
    /// <summary>Not sent: shows Retry.</summary>
    Failed,
}

/// <summary>When a text field updates its bound <c>Value</c>.</summary>
public enum FieldBindEvent
{
    /// <summary>On every keystroke (the element's <c>input</c> event), like Blazor's <c>@bind:event="oninput"</c>. The default.</summary>
    Input,
    /// <summary>When the value is committed (blur after editing, or clear: the element's <c>change</c> event).</summary>
    Change,
}

/// <summary>How the options of a radio group look.</summary>
public enum RadioOptionType
{
    /// <summary>Round radios with their labels.</summary>
    Default,
    /// <summary>Segments of one grey track.</summary>
    Button,
}

/// <summary>Look of the chosen segment of a radio group with <see cref="RadioOptionType.Button"/>.</summary>
public enum RadioButtonStyle
{
    /// <summary>Raised white segment.</summary>
    Outline,
    /// <summary>Filled with the primary color.</summary>
    Solid,
}

/// <summary>Size of a switch.</summary>
public enum SwitchSize
{
    /// <summary>24 px high.</summary>
    Default,
    /// <summary>16 px high.</summary>
    Small,
}

/// <summary>Look of a switch.</summary>
public enum SwitchVariant
{
    /// <summary>A track with a sliding knob.</summary>
    Pill,
    /// <summary>Both labels side by side, the current one filled.</summary>
    Segmented,
}

/// <summary>Where the step buttons of a number input are.</summary>
public enum InputNumberControlsLayout
{
    /// <summary>− and + at both ends, always visible.</summary>
    Sides,
    /// <summary>Small ▲ / ▼ at the right, shown on hover.</summary>
    Stacked,
}

/// <summary>Where <see cref="EuiTooltip"/> shows its hint; it flips to the other side when it does not fit.</summary>
public enum TooltipPlacement
{
    /// <summary>Above, centered (the default).</summary>
    Top,
    /// <summary>Above, aligned with the start edge.</summary>
    TopLeft,
    /// <summary>Above, aligned with the end edge.</summary>
    TopRight,
    /// <summary>Below, centered.</summary>
    Bottom,
    /// <summary>Below, aligned with the start edge.</summary>
    BottomLeft,
    /// <summary>Below, aligned with the end edge.</summary>
    BottomRight,
    /// <summary>On the left, centered.</summary>
    Left,
    /// <summary>On the left, aligned with the top.</summary>
    LeftTop,
    /// <summary>On the left, aligned with the bottom.</summary>
    LeftBottom,
    /// <summary>On the right, centered.</summary>
    Right,
    /// <summary>On the right, aligned with the top.</summary>
    RightTop,
    /// <summary>On the right, aligned with the bottom.</summary>
    RightBottom,
}

/// <summary>How <see cref="EuiTooltip"/> opens.</summary>
public enum TooltipTrigger
{
    /// <summary>Pointer over the element, or keyboard focus (the default).</summary>
    Hover,
    /// <summary>Focus only.</summary>
    Focus,
    /// <summary>A click toggles it; a click outside closes it.</summary>
    Click,
}

/// <summary>How <see cref="EuiDropdown"/> opens.</summary>
public enum DropdownTrigger
{
    /// <summary>Pointer over the trigger (the default of <see cref="EuiDropdown"/>).</summary>
    Hover,
    /// <summary>A click toggles it (the default of <see cref="EuiDropdownButton"/>).</summary>
    Click,
    /// <summary>A right click opens it at the pointer.</summary>
    ContextMenu,
}

/// <summary>Where the menu of <see cref="EuiDropdown"/> sits; it flips up or down when it does not fit.</summary>
public enum DropdownPlacement
{
    /// <summary>Below, aligned with the start edge (the default of <see cref="EuiDropdown"/>).</summary>
    BottomLeft,
    /// <summary>Below, centered.</summary>
    Bottom,
    /// <summary>Below, aligned with the end edge (the default of <see cref="EuiDropdownButton"/>).</summary>
    BottomRight,
    /// <summary>Above, aligned with the start edge.</summary>
    TopLeft,
    /// <summary>Above, centered.</summary>
    Top,
    /// <summary>Above, aligned with the end edge.</summary>
    TopRight,
}

/// <summary>How <see cref="EuiPopover"/> opens.</summary>
public enum PopoverTrigger
{
    /// <summary>Pointer over the element, or keyboard focus (the default).</summary>
    Hover,
    /// <summary>Focus only.</summary>
    Focus,
    /// <summary>A click toggles it; a click outside closes it.</summary>
    Click,
    /// <summary>A right click (context menu) opens it; a click outside closes it.</summary>
    ContextMenu,
}

/// <summary>Size of <see cref="EuiSpin"/>.</summary>
public enum SpinSize
{
    /// <summary>16 px.</summary>
    Small,
    /// <summary>24 px (the default).</summary>
    Default,
    /// <summary>40 px.</summary>
    Large,
}

/// <summary>Built-in picture of <see cref="EuiEmpty"/>.</summary>
public enum EmptyImage
{
    /// <summary>The large picture (the default).</summary>
    Default,
    /// <summary>A small picture for tight places (tables, selects, cards).</summary>
    Simple,
    /// <summary>No picture.</summary>
    None,
}

/// <summary>Kind of a message of <see cref="IEuiMessages"/>: its icon and stripe color.</summary>
public enum MessageType
{
    /// <summary>Green check.</summary>
    Success,
    /// <summary>Blue info.</summary>
    Info,
    /// <summary>Yellow warning.</summary>
    Warning,
    /// <summary>Red error.</summary>
    Error,
    /// <summary>A spinner; stays until closed when the duration is 0.</summary>
    Loading,
}

/// <summary>Kind of a notification of <see cref="IEuiNotifications"/>: its icon and top strip color.</summary>
public enum NotificationType
{
    /// <summary>Green check.</summary>
    Success,
    /// <summary>Blue info.</summary>
    Info,
    /// <summary>Yellow warning.</summary>
    Warning,
    /// <summary>Red error.</summary>
    Error,
}

/// <summary>Screen corner (or edge) of a notification.</summary>
public enum NotificationPlacement
{
    /// <summary>Top right (the default).</summary>
    TopRight,
    /// <summary>Top left.</summary>
    TopLeft,
    /// <summary>Top, centered.</summary>
    Top,
    /// <summary>Bottom right.</summary>
    BottomRight,
    /// <summary>Bottom left.</summary>
    BottomLeft,
    /// <summary>Bottom, centered.</summary>
    Bottom,
}

/// <summary>Status of a step of <see cref="EuiSteps"/>.</summary>
public enum StepStatus
{
    /// <summary>Not reached yet.</summary>
    Wait,
    /// <summary>In progress.</summary>
    Process,
    /// <summary>Done.</summary>
    Finish,
    /// <summary>Failed.</summary>
    Error,
}

/// <summary>Layout direction of <see cref="EuiSteps"/>.</summary>
public enum StepsDirection
{
    /// <summary>A row (turns vertical when narrow, unless Responsive is false).</summary>
    Horizontal,
    /// <summary>A column.</summary>
    Vertical,
}

/// <summary>Where the texts of <see cref="EuiSteps"/> sit: beside or below the icons.</summary>
public enum StepsLabelPlacement
{
    /// <summary>Beside the icons.</summary>
    Horizontal,
    /// <summary>Below the icons.</summary>
    Vertical,
}

/// <summary>Size of <see cref="EuiSteps"/>.</summary>
public enum StepsSize
{
    /// <summary>32 px circles.</summary>
    Default,
    /// <summary>24 px circles.</summary>
    Small,
}

/// <summary>Look of <see cref="EuiSteps"/>.</summary>
public enum StepsType
{
    /// <summary>Each step a segment of one progress bar with a "Step N" caption (horizontal only).</summary>
    Bar,
    /// <summary>Numbered circles joined by lines.</summary>
    Numbered,
}

/// <summary>Where labels sit in an <c>EuiForm</c>.</summary>
public enum FormLayout
{
    /// <summary>Label beside the field (from the sm breakpoint; above it on phones). The default.</summary>
    Horizontal,
    /// <summary>Label above the field.</summary>
    Vertical,
    /// <summary>Items side by side in a wrapping row.</summary>
    Inline,
}

/// <summary>Label alignment in the horizontal form layout.</summary>
public enum FormLabelAlign
{
    /// <summary>Left (the default).</summary>
    Left,
    /// <summary>Right, next to the field.</summary>
    Right,
}

/// <summary>Mark on form labels.</summary>
public enum FormRequiredMark
{
    /// <summary>A red * after the label of required fields (the default).</summary>
    Shown,
    /// <summary>No mark.</summary>
    Hidden,
    /// <summary>"(optional)" after the label of fields that are not required.</summary>
    Optional,
}

/// <summary>Status shown by an <c>EuiFormItem</c> (help text color, feedback icon).</summary>
public enum FormItemStatus
{
    /// <summary>Red: invalid.</summary>
    Error,
    /// <summary>Amber.</summary>
    Warning,
    /// <summary>Green check (with HasFeedback).</summary>
    Success,
    /// <summary>Spinner while checking.</summary>
    Validating,
}

/// <summary>Attribute values of the enums (no reflection, so it is safe with trimming and AOT).</summary>
public static class EuiEnum
{
    /// <summary>The attribute value the Web Components expect for <paramref name="value"/>.</summary>
    public static string ToAttribute<TEnum>(TEnum value) where TEnum : struct, Enum => value switch
    {
        EuiSize s => s switch { EuiSize.Small => "small", EuiSize.Large => "large", _ => "middle" },
        ButtonType t => t switch { ButtonType.Primary => "primary", ButtonType.Dashed => "dashed", ButtonType.Text => "text", ButtonType.Link => "link", _ => "default" },
        ButtonVariant v => v switch { ButtonVariant.Solid => "solid", ButtonVariant.Dashed => "dashed", ButtonVariant.Filled => "filled", ButtonVariant.Text => "text", ButtonVariant.Link => "link", _ => "outlined" },
        ButtonShape s => s switch { ButtonShape.Circle => "circle", ButtonShape.Round => "round", _ => "default" },
        HoldDirection d => d switch { HoldDirection.Left => "left", HoldDirection.Up => "up", HoldDirection.Down => "down", HoldDirection.Center => "center", _ => "right" },
        HoldRelease r => r switch { HoldRelease.Pause => "pause", HoldRelease.Drain => "drain", _ => "reset" },
        ButtonHtmlType h => h switch { ButtonHtmlType.Submit => "submit", ButtonHtmlType.Reset => "reset", _ => "button" },
        TagVariant v => v switch { TagVariant.Outlined => "outlined", TagVariant.Solid => "solid", TagVariant.Dot => "dot", _ => "filled" },
        TagShape s => s switch { TagShape.Round => "round", _ => "default" },
        AlertType t => t switch { AlertType.Success => "success", AlertType.Warning => "warning", AlertType.Error => "error", _ => "info" },
        AlertVariant v => v switch { AlertVariant.Soft => "soft", AlertVariant.Solid => "solid", _ => "accent" },
        CardVariant v => v switch { CardVariant.Outlined => "outlined", CardVariant.Borderless => "borderless", CardVariant.Filled => "filled", CardVariant.Accent => "accent", _ => "elevated" },
        CardSize s => s switch { CardSize.Small => "small", _ => "default" },
        CardTool t => t switch { CardTool.Maximize => "maximize", CardTool.Reload => "reload", CardTool.Close => "close", _ => "collapse" },
        TabsType t => t switch { TabsType.Line => "line", TabsType.Card => "card", TabsType.EditableCard => "editable-card", TabsType.Segmented => "segmented", _ => "pills" },
        TabPosition p => p switch { TabPosition.Left => "left", TabPosition.Right => "right", TabPosition.Bottom => "bottom", _ => "top" },
        TabsIndicatorAlign a => a switch { TabsIndicatorAlign.Start => "start", TabsIndicatorAlign.End => "end", _ => "center" },
        DatePickerMode m => m switch { DatePickerMode.Week => "week", DatePickerMode.Month => "month", DatePickerMode.Time => "time", _ => "date" },
        FieldStatus s => s switch { FieldStatus.Warning => "warning", _ => "error" },
        TabItemStatus s => s switch { TabItemStatus.Dirty => "dirty", _ => "error" },
        FieldVariant v => v switch { FieldVariant.Filled => "filled", FieldVariant.Borderless => "borderless", FieldVariant.Underlined => "underlined", _ => "outlined" },
        RangePresetName n => n switch
        {
            RangePresetName.Yesterday => "yesterday",
            RangePresetName.Last7Days => "last7Days",
            RangePresetName.Last30Days => "last30Days",
            RangePresetName.ThisWeek => "thisWeek",
            RangePresetName.LastWeek => "lastWeek",
            RangePresetName.ThisMonth => "thisMonth",
            RangePresetName.LastMonth => "lastMonth",
            RangePresetName.ThisQuarter => "thisQuarter",
            RangePresetName.LastQuarter => "lastQuarter",
            RangePresetName.ThisYear => "thisYear",
            RangePresetName.LastYear => "lastYear",
            _ => "today",
        },
        TableVariant v => v switch { TableVariant.Clean => "clean", _ => "filled" },
        ColumnAlign a => a switch { ColumnAlign.Center => "center", ColumnAlign.Right => "right", _ => "left" },
        ColumnFixed f => f switch { ColumnFixed.Right => "right", _ => "left" },
        SortOrder o => o switch { SortOrder.Descend => "descend", _ => "ascend" },
        TableSelectionType t => t switch { TableSelectionType.Radio => "radio", _ => "checkbox" },
        TableExportFormat f => f switch { TableExportFormat.Xlsx => "xlsx", _ => "csv" },
        PaginationVariant v => v switch { PaginationVariant.Pills => "pills", PaginationVariant.Minimal => "minimal", _ => "outlined" },
        PaginationSize s => s switch { PaginationSize.Small => "small", _ => "default" },
        PaginationAlign a => a switch { PaginationAlign.Start => "start", PaginationAlign.Center => "center", _ => "end" },
        ModalVariant v => v switch { ModalVariant.Classic => "classic", _ => "sectioned" },
        DialogType t => t switch { DialogType.Info => "info", DialogType.Success => "success", DialogType.Warning => "warning", DialogType.Error => "error", _ => "confirm" },
        ModalCancelTrigger t => t switch { ModalCancelTrigger.Close => "close", ModalCancelTrigger.Mask => "mask", ModalCancelTrigger.Escape => "escape", _ => "cancel" },
        DrawerPlacement p => p switch { DrawerPlacement.Left => "left", DrawerPlacement.Top => "top", DrawerPlacement.Bottom => "bottom", _ => "right" },
        DrawerSize s => s switch { DrawerSize.Large => "large", _ => "default" },
        DrawerCloseTrigger t => t switch { DrawerCloseTrigger.Mask => "mask", DrawerCloseTrigger.Escape => "escape", _ => "close" },
        TabsEditAction a => a switch { TabsEditAction.Remove => "remove", _ => "add" },
        FieldBindEvent e => e switch { FieldBindEvent.Change => "change", _ => "input" },
        RibbonPlacement r => r switch { RibbonPlacement.Start => "start", _ => "end" },
        CompareLayout l => l switch { CompareLayout.Vertical => "vertical", _ => "horizontal" },
        CompareTrigger t => t switch { CompareTrigger.Hover => "hover", _ => "drag" },
        AnchorDirection d => d switch { AnchorDirection.Horizontal => "horizontal", _ => "vertical" },
        CodeBlockVariant v => v switch { CodeBlockVariant.Light => "light", _ => "dark" },
        BackgroundVariant v => v switch { BackgroundVariant.Grid => "grid", BackgroundVariant.Lines => "lines", BackgroundVariant.Plus => "plus", BackgroundVariant.Waves => "waves", BackgroundVariant.Stars => "stars", BackgroundVariant.Gradient => "gradient", BackgroundVariant.Spotlight => "spotlight", BackgroundVariant.Mesh => "mesh", BackgroundVariant.Aurora => "aurora", _ => "dots" },
        BackgroundFade f => f switch { BackgroundFade.Top => "top", BackgroundFade.Bottom => "bottom", BackgroundFade.Edges => "edges", BackgroundFade.Center => "center", _ => "none" },
        ChatMessageStatus c => c switch { ChatMessageStatus.Sending => "sending", ChatMessageStatus.Delivered => "delivered", ChatMessageStatus.Read => "read", ChatMessageStatus.Failed => "failed", _ => "sent" },
        RadioOptionType t => t switch { RadioOptionType.Button => "button", _ => "default" },
        RadioButtonStyle b => b switch { RadioButtonStyle.Solid => "solid", _ => "outline" },
        SwitchSize s => s switch { SwitchSize.Small => "small", _ => "default" },
        SwitchVariant v => v switch { SwitchVariant.Segmented => "segmented", _ => "pill" },
        InputNumberControlsLayout l => l switch { InputNumberControlsLayout.Stacked => "stacked", _ => "sides" },
        InputNumberFormat f => f switch { InputNumberFormat.Thousands => "thousands", _ => "none" },
        TooltipPlacement p => p switch
        {
            TooltipPlacement.TopLeft => "topLeft",
            TooltipPlacement.TopRight => "topRight",
            TooltipPlacement.Bottom => "bottom",
            TooltipPlacement.BottomLeft => "bottomLeft",
            TooltipPlacement.BottomRight => "bottomRight",
            TooltipPlacement.Left => "left",
            TooltipPlacement.LeftTop => "leftTop",
            TooltipPlacement.LeftBottom => "leftBottom",
            TooltipPlacement.Right => "right",
            TooltipPlacement.RightTop => "rightTop",
            TooltipPlacement.RightBottom => "rightBottom",
            _ => "top",
        },
        TooltipTrigger t => t switch { TooltipTrigger.Focus => "focus", TooltipTrigger.Click => "click", _ => "hover" },
        PopoverTrigger t => t switch { PopoverTrigger.Focus => "focus", PopoverTrigger.Click => "click", PopoverTrigger.ContextMenu => "contextMenu", _ => "hover" },
        DropdownTrigger t => t switch { DropdownTrigger.Click => "click", DropdownTrigger.ContextMenu => "contextMenu", _ => "hover" },
        DropdownPlacement p => p switch
        {
            DropdownPlacement.Bottom => "bottom",
            DropdownPlacement.BottomRight => "bottomRight",
            DropdownPlacement.TopLeft => "topLeft",
            DropdownPlacement.Top => "top",
            DropdownPlacement.TopRight => "topRight",
            _ => "bottomLeft",
        },
        SpinSize s => s switch { SpinSize.Small => "small", SpinSize.Large => "large", _ => "default" },
        EmptyImage i => i switch { EmptyImage.Simple => "simple", EmptyImage.None => "false", _ => "default" },
        MessageType t => t switch { MessageType.Success => "success", MessageType.Warning => "warning", MessageType.Error => "error", MessageType.Loading => "loading", _ => "info" },
        NotificationType t => t switch { NotificationType.Success => "success", NotificationType.Warning => "warning", NotificationType.Error => "error", _ => "info" },
        NotificationPlacement p => p switch { NotificationPlacement.TopLeft => "topLeft", NotificationPlacement.Top => "top", NotificationPlacement.BottomRight => "bottomRight", NotificationPlacement.BottomLeft => "bottomLeft", NotificationPlacement.Bottom => "bottom", _ => "topRight" },
        StepStatus s => s switch { StepStatus.Wait => "wait", StepStatus.Finish => "finish", StepStatus.Error => "error", _ => "process" },
        StepsDirection d => d switch { StepsDirection.Vertical => "vertical", _ => "horizontal" },
        StepsLabelPlacement l => l switch { StepsLabelPlacement.Vertical => "vertical", _ => "horizontal" },
        StepsSize s => s switch { StepsSize.Small => "small", _ => "default" },
        StepsType t => t switch { StepsType.Numbered => "numbered", _ => "bar" },
        FormLayout l => l switch { FormLayout.Vertical => "vertical", FormLayout.Inline => "inline", _ => "horizontal" },
        FormLabelAlign a => a switch { FormLabelAlign.Right => "right", _ => "left" },
        FormRequiredMark m => m switch { FormRequiredMark.Hidden => "false", FormRequiredMark.Optional => "optional", _ => "true" },
        FormItemStatus s => s switch { FormItemStatus.Success => "success", FormItemStatus.Warning => "warning", FormItemStatus.Validating => "validating", _ => "error" },
        _ => throw new ArgumentOutOfRangeException(nameof(value), value, "Unknown ESSENTIAL UI enum"),
    };

    /// <summary>
    /// The enum value whose attribute value is <paramref name="attribute"/> (used to read event details,
    /// e.g. a modal's cancel trigger); null when none matches.
    /// </summary>
    public static TEnum? FromAttribute<TEnum>(string? attribute) where TEnum : struct, Enum
    {
        if (attribute is null) return null;
        foreach (var v in Enum.GetValues<TEnum>())
            if (string.Equals(ToAttribute(v), attribute, StringComparison.Ordinal)) return v;
        return null;
    }
}
