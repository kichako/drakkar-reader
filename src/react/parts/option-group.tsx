import { useId } from "react";

interface OptionGroupProps<Value extends string> {
    legend: string;
    value: Value;
    options: { value: Value; label: string }[];
    onChange: (value: Value) => void;
}

/** A group of mutually exclusive options (native radios, so keyboard and screen readers work out of the box). */
export function OptionGroup<Value extends string>({ legend, value, options, onChange }: OptionGroupProps<Value>){
    const name = useId();

    return (
        <fieldset className="dr-options">
            <legend>{ legend }</legend>
            { options.map(option => (
                <label key={ option.value } data-checked={ option.value === value || undefined }>
                    <input type="radio" name={ name } value={ option.value } checked={ option.value === value } onChange={ () => onChange(option.value) } />
                    <span>{ option.label }</span>
                </label>
            )) }
        </fieldset>
    );
}
