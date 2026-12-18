using System.Linq.Expressions;
using Microsoft.AspNetCore.Components.Forms;

namespace EssentialUI.Blazor;

/// <summary>
/// Ties a field component to the <see cref="EditContext"/> of the <c>EditForm</c> around it: the field
/// named by the value expression (set by <c>@bind-Value</c>) is told about changes, and the component
/// re-renders when its validation messages change. Without an edit context or an expression it does nothing.
/// </summary>
internal sealed class EuiFieldValidation(Action changed) : IDisposable
{
    private EditContext? _context;
    private FieldIdentifier? _field;

    /// <summary>Follows the current edit context and field. Call on every parameter set.</summary>
    public void Update<T>(EditContext? context, Expression<Func<T>>? expression)
    {
        // without an expression there is no field to follow, so no need to listen
        var next = expression is null ? null : context;
        if (!ReferenceEquals(next, _context))
        {
            Dispose();
            _context = next;
            if (next is not null) next.OnValidationStateChanged += OnValidationStateChanged;
        }
        // like the built-in inputs: the field is worked out once per edit context (@bind makes a new lambda each render)
        if (next is not null && _field is null) _field = FieldIdentifier.Create(expression!);
    }

    /// <summary>True when the field has validation messages.</summary>
    public bool Invalid => _context is not null && _field is FieldIdentifier f && _context.GetValidationMessages(f).Any();

    /// <summary>The field's validation messages (none without an edit context or expression).</summary>
    public IEnumerable<string> Messages => _context is not null && _field is FieldIdentifier f ? _context.GetValidationMessages(f) : [];

    /// <summary>Tells the edit context the field changed (it validates the field).</summary>
    public void NotifyChanged()
    {
        if (_context is not null && _field is FieldIdentifier f) _context.NotifyFieldChanged(f);
    }

    private void OnValidationStateChanged(object? sender, ValidationStateChangedEventArgs e) => changed();

    /// <summary>Stops listening to the edit context.</summary>
    public void Dispose()
    {
        if (_context is not null) _context.OnValidationStateChanged -= OnValidationStateChanged;
        _context = null;
        _field = null;
    }
}
