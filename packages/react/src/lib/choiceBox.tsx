import { forwardRef } from 'react';
import type { ChangeEvent, InputHTMLAttributes } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CHOICE_PARTS, checkDrawn, choiceInputClass, drawCheck } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { Check, Minus } from './icons.tsx';
import type { Slot } from '../components/ConfigProvider/componentProps.ts';

// Shared look of the library's checkbox and radio (recipes/choice.js in the core package): a styled native
// input (keyboard, forms and screen readers keep working) with the mark drawn on top.

export interface ChoiceBoxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'slot'> {
  /** Checkbox (default) or radio */
  type?: 'checkbox' | 'radio';
  /** Class of the wrapper around the input and its mark */
  className?: string;
  /** Part helpers of the component using it: the input is part 'control', the mark part 'indicator' */
  slot?: Slot<'control' | 'indicator'>;
}

/**
 * The input plus its mark. Extra props go to the <input>; className to the wrapper.
 * `slot` (optional, from slots() of the component using it) marks the input as part 'control' and the
 * mark as part 'indicator', so their classNames / styles reach them.
 */
const ChoiceBox = forwardRef<HTMLInputElement, ChoiceBoxProps>(function ChoiceBox({ type = 'checkbox', className, slot, onChange, ...props }, ref) {
  const part = (name: 'control' | 'indicator', base: string) => (slot ? slot(name, base) : { className: base });
  return (
    <span className={cx(CHOICE_PARTS.wrapper, className)} onAnimationEnd={(e) => checkDrawn(e.currentTarget.querySelector('input'))}>
      <input
        ref={ref}
        type={type}
        {...part('control', choiceInputClass(type))}
        {...props}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          drawCheck(e.currentTarget);
          onChange?.(e);
        }}
      />
      {type === 'radio' ? (
        <span aria-hidden="true" {...part('indicator', CHOICE_PARTS.dot)} />
      ) : (
        <>
          <Check aria-hidden="true" strokeWidth={3.5} {...part('indicator', CHOICE_PARTS.check)} />
          <Minus aria-hidden="true" strokeWidth={3.5} {...part('indicator', CHOICE_PARTS.dash)} />
        </>
      )}
    </span>
  );
});

export default ChoiceBox;
