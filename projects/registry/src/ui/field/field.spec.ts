import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Input } from '@/components/ui/input/input';
import { Switch } from '@/components/ui/switch/switch';
import {
  Field,
  FieldContent,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from './field';

const imports = [
  Field,
  FieldContent,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  Switch,
];

describe('Field', () => {
  it('names and describes its control, and gives every part its data-slot', async () => {
    await render(
      `<div t0FieldGroup data-testid="group">
         <div t0Field data-testid="field">
           <label t0FieldLabel>Username</label>
           <input t0Input />
           <p t0FieldDescription>Your public name.</p>
         </div>
       </div>`,
      { imports },
    );
    const box = screen.getByRole('textbox', { name: 'Username' });
    expect(box).toHaveAccessibleDescription('Your public name.');
    expect(screen.getByTestId('field')).toHaveAttribute('data-slot', 'field');
    expect(screen.getByTestId('field')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByTestId('group')).toHaveAttribute('data-slot', 'field-group');
    expect(screen.getByText('Username')).toHaveAttribute('data-slot', 'field-label');
    expect(screen.getByText('Your public name.')).toHaveAttribute('data-slot', 'field-description');
  });

  it('shows its error only while invalid, and marks every part', async () => {
    const { rerender } = await render(
      `<div t0Field [invalid]="invalid" data-testid="field">
         <label t0FieldLabel>Email</label>
         <input t0Input />
         <p t0FieldError>Enter an email.</p>
       </div>`,
      { imports, componentProperties: { invalid: undefined as boolean | undefined } },
    );
    expect(screen.getByText('Enter an email.')).not.toBeVisible();
    await rerender({ componentProperties: { invalid: true } });
    const error = screen.getByText('Enter an email.');
    expect(error).toBeVisible();
    expect(error).toHaveAttribute('data-slot', 'field-error');
    expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
    expect(screen.getByText('Email')).toHaveAttribute('data-invalid');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Enter an email.');
  });

  it('lays a switch beside its content, and a label click toggles it', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Field orientation="horizontal" data-testid="field">
         <div t0FieldContent data-testid="content">
           <label t0FieldLabel>Weekly digest</label>
           <p t0FieldDescription>Every Monday.</p>
         </div>
         <button t0Switch></button>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('field')).toHaveAttribute('data-orientation', 'horizontal');
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'field-content');
    const control = screen.getByRole('switch', { name: 'Weekly digest' });
    expect(control).toHaveAccessibleDescription('Every Monday.');
    await user.click(screen.getByText('Weekly digest'));
    expect(control).toHaveAttribute('aria-checked', 'true');
  });

  it('disables every control in a disabled field set, and names the group', async () => {
    await render(
      `<fieldset t0FieldSet disabled>
         <legend t0FieldLegend>Address</legend>
         <div t0Field><label t0FieldLabel>Street</label><input t0Input /></div>
         <div t0Field>
           <label t0FieldLabel>Country</label>
           <select t0FieldControl><option>Portugal</option></select>
         </div>
       </fieldset>`,
      { imports },
    );
    expect(screen.getByRole('group', { name: 'Address' })).toHaveAttribute('data-slot', 'field-set');
    expect(screen.getByText('Address')).toHaveAttribute('data-variant', 'legend');
    expect(screen.getByRole('textbox', { name: 'Street' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Country' })).toBeDisabled();
  });

  it('lets a user class win on the field and its parts', async () => {
    await render(
      `<div t0Field class="gap-6" data-testid="field">
         <label t0FieldLabel class="text-base">Name</label>
         <input t0Input />
         <p t0FieldDescription class="text-xs">Hint</p>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('field')).toHaveClass('gap-6');
    expect(screen.getByTestId('field')).not.toHaveClass('gap-2');
    expect(screen.getByText('Name')).toHaveClass('text-base');
    expect(screen.getByText('Name')).not.toHaveClass('text-sm');
    expect(screen.getByText('Hint')).not.toHaveClass('text-sm');
  });
});
