using System.Text.Json;
using EssentialUI.Blazor;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.RenderTree;
using Microsoft.Extensions.Logging.Abstractions;

/// <summary>
/// A minimal interactive renderer for tests: it keeps the current attributes of the rendered elements
/// (later elements win when names repeat) and the event handler ids, so a test can fire element
/// events (as the browser script would) and check the callbacks and the re-rendered attributes.
/// </summary>
sealed class CaptureRenderer : Renderer
{
    public CaptureRenderer() : this(new NoServices()) { }

    private CaptureRenderer(NoServices services) : base(services, NullLoggerFactory.Instance) => Services = services;

    /// <summary>A renderer with other services (e.g. without IJSRuntime); <see cref="Services"/> is then unused.</summary>
    public CaptureRenderer(IServiceProvider services) : base(services, NullLoggerFactory.Instance) => Services = new NoServices();

    /// <summary>The services of the rendered components (its <see cref="NoServices.Js"/> records JavaScript calls).</summary>
    public NoServices Services { get; }

    /// <summary>Attribute name to value, of the last batch (and earlier ones, unless removed).</summary>
    public Dictionary<string, object?> Attributes { get; } = new(StringComparer.Ordinal);

    /// <summary>Event attribute name (e.g. <c>oneuichange</c>) to handler id.</summary>
    public Dictionary<string, ulong> Handlers { get; } = new(StringComparer.Ordinal);

    public override Dispatcher Dispatcher { get; } = Dispatcher.CreateDefault();

    protected override RendererInfo RendererInfo { get; } = new("Test", isInteractive: true);

    protected override void HandleException(Exception exception) => throw exception;

    protected override Task UpdateDisplayAsync(in RenderBatch batch)
    {
        var frames = batch.ReferenceFrames;
        for (var i = 0; i < frames.Count; i++)
        {
            var f = frames.Array[i];
            if (f.FrameType != RenderTreeFrameType.Attribute) continue;
            if (f.AttributeEventHandlerId != 0) Handlers[f.AttributeName] = f.AttributeEventHandlerId;
            else Attributes[f.AttributeName] = f.AttributeValue;
        }
        for (var c = 0; c < batch.UpdatedComponents.Count; c++)
        {
            var diff = batch.UpdatedComponents.Array[c];
            for (var e = 0; e < diff.Edits.Count; e++)
            {
                var edit = diff.Edits.Array[e];
                if (edit.Type == RenderTreeEditType.RemoveAttribute)
                {
                    Attributes.Remove(edit.RemovedAttributeName!);
                    Handlers.Remove(edit.RemovedAttributeName!);
                }
            }
        }
        return Task.CompletedTask;
    }

    private int _root = -1;

    /// <summary>Renders <typeparamref name="T"/> (the first call) or renders it again with new parameters.</summary>
    public Task Render<T>(Dictionary<string, object?> parameters) where T : IComponent =>
        Dispatcher.InvokeAsync(async () =>
        {
            if (_root < 0) _root = AssignRootComponentId(InstantiateComponent(typeof(T)));
            await RenderRootComponentAsync(_root, ParameterView.FromDictionary(parameters));
        });

    /// <summary>Fires an element event (e.g. <c>oneuichange</c>) with a JSON detail, as a CustomEvent.</summary>
    public Task Fire(string eventAttribute, string detailJson, bool isCustom = true)
    {
        if (!Handlers.TryGetValue(eventAttribute, out var id)) throw new InvalidOperationException($"no handler for {eventAttribute}");
        var args = new EuiEventArgs { Detail = JsonDocument.Parse(detailJson).RootElement.Clone(), IsCustom = isCustom };
        return Dispatcher.InvokeAsync(() => DispatchEventAsync(id, null, args));
    }
}
