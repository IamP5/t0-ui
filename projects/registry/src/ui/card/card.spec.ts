import { render, screen } from '@testing-library/angular';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card';

const imports = [Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter];

describe('Card', () => {
  it('gives every part its data-slot', async () => {
    await render(
      `<div t0Card data-testid="card">
         <div t0CardHeader data-testid="header">
           <div t0CardTitle>Plan</div>
           <div t0CardDescription>Billed monthly</div>
           <div t0CardAction data-testid="action">Edit</div>
         </div>
         <div t0CardContent data-testid="content">Body</div>
         <div t0CardFooter data-testid="footer">Footer</div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('card')).toHaveAttribute('data-slot', 'card');
    expect(screen.getByTestId('card')).toHaveAttribute('data-size', 'default');
    expect(screen.getByTestId('header')).toHaveAttribute('data-slot', 'card-header');
    expect(screen.getByText('Plan')).toHaveAttribute('data-slot', 'card-title');
    expect(screen.getByText('Billed monthly')).toHaveAttribute('data-slot', 'card-description');
    expect(screen.getByTestId('action')).toHaveAttribute('data-slot', 'card-action');
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'card-content');
    expect(screen.getByTestId('footer')).toHaveAttribute('data-slot', 'card-footer');
  });

  it('sets the size hook and lets a user class win', async () => {
    await render(`<div t0Card size="sm" class="rounded-none bg-muted" data-testid="card"></div>`, {
      imports,
    });
    const card = screen.getByTestId('card');
    expect(card).toHaveAttribute('data-size', 'sm');
    expect(card).toHaveClass('rounded-none', 'bg-muted');
    expect(card).not.toHaveClass('rounded-xl');
    expect(card).not.toHaveClass('bg-card');
  });

  it('sets the title in the heading font', async () => {
    await render(`<div t0CardTitle>Plan</div>`, { imports });
    expect(screen.getByText('Plan')).toHaveClass('font-heading');
  });
});
