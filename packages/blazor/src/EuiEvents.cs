using System.Text.Json;
using Microsoft.AspNetCore.Components;

namespace EssentialUI.Blazor;

/// <summary>
/// Arguments of an ESSENTIAL UI element event (<c>change</c>, <c>open-change</c>, <c>close</c>, ...).
/// <see cref="Detail"/> is the event's detail as JSON (values the element sends, e.g. <c>{ "value": "a" }</c>).
/// </summary>
public class EuiEventArgs : EventArgs
{
    /// <summary>The event detail as JSON; <see cref="JsonValueKind.Undefined"/> for a native browser event of the same name.</summary>
    public JsonElement Detail { get; set; }

    /// <summary>True when the event came from the element itself (a CustomEvent), not a native event of the same name from inside it.</summary>
    public bool IsCustom { get; set; }
}

/// <summary>
/// The element events as Blazor event attributes, e.g. <c>@oneuichange</c>. The components expose them
/// as typed <see cref="EventCallback{T}"/> parameters; use these only on raw <c>&lt;eui-*&gt;</c> tags.
/// The JavaScript side (Klaveriuzent.EssentialUI.Blazor.lib.module.js) registers the same names.
/// </summary>
[EventHandler("oneuichange", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiinput", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiopenchange", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiclose", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiafterclose", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuisearch", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuitabclick", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiedit", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiok", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuicancel", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiselect", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiselectionchange", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuirowclick", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuicollapse", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuireload", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiafteropenchange", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuipressenter", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuisend", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiretry", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiloadmore", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuistop", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuicopied", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuinavigate", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiholdstart", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiholdcancel", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiholdprogress", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuishowsizechange", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiexpand", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuicolumnresize", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiconfirm", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuiaction", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
[EventHandler("oneuidelete", typeof(EuiEventArgs), enableStopPropagation: true, enablePreventDefault: true)]
public static class EventHandlers
{
}
