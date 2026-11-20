// W03-10: situation input, decision screens and first-use disclaimer, against fixtures (TESTING_STRATEGY §8).
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createFixtureClient } from '../api/fixtureClient.js';
import { DISCLAIMER } from '../content/disclaimer.js';
import { PII_WARNING } from '../content/situation.js';
import { DISCLAIMER_SEEN_KEY } from '../flow/disclaimer.js';
import { describeAndSubmit, renderApp } from '../test-utils.jsx';

const textbox = () => screen.getByRole('textbox', { name: 'What happened?' });
const h1 = () => screen.getByRole('heading', { level: 1 });

function spyClient(sample = 'accept') {
  const client = createFixtureClient({ sample });
  return {
    submitSituation: vi.fn(client.submitSituation),
    confirmSituation: vi.fn(client.confirmSituation),
    listLifeEvents: vi.fn(client.listLifeEvents),
  };
}

beforeEach(() => window.sessionStorage.clear());

// ------------------------------------------------------------------ first use (E6-8, FR14)

describe('first-use disclaimer', () => {
  it('is a page, not a dialog, with the approved text and what happens next', () => {
    renderApp('/start', { disclaimerSeen: false });
    expect(h1()).toHaveTextContent('Before you start');
    const main = screen.getByRole('main');
    expect(main).toHaveTextContent(DISCLAIMER);
    expect(main).toHaveTextContent(PII_WARNING);
    const steps = within(main).getByRole('list', { name: 'What happens next' });
    expect(within(steps).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('must be acknowledged before the flow starts, and is remembered for the session', async () => {
    renderApp('/describe', { disclaimerSeen: false });
    expect(h1()).toHaveTextContent('Before you start');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'I understand, continue' })));
    expect(h1()).toHaveTextContent('What happened?');
    expect(window.sessionStorage.getItem(DISCLAIMER_SEEN_KEY)).toBe('yes');
  });

  it('stays in the footer of every page', () => {
    renderApp('/describe');
    expect(screen.getByTestId('disclaimer')).toHaveTextContent(DISCLAIMER);
  });
});

// ------------------------------------------------------------------ situation input (E6-1)

describe('situation input', () => {
  it('has a labelled field, a linked counter, the PII warning and an unticked consent box', () => {
    renderApp('/describe');
    const field = textbox();
    expect(screen.getByText('0 of 1,000 characters')).toBeInTheDocument();
    const describedBy = field.getAttribute('aria-describedby').split(' ');
    const counter = screen.getByText('0 of 1,000 characters');
    expect(describedBy).toContain(counter.id);
    expect(describedBy).toContain(screen.getByText(PII_WARNING).id);
    expect(screen.getByRole('checkbox', { name: /Help improve Nyayam/ })).not.toBeChecked();
  });

  it('counts characters as they are typed', () => {
    renderApp('/describe');
    fireEvent.change(textbox(), { target: { value: 'Seller refuses' } });
    expect(screen.getByText('14 of 1,000 characters')).toBeInTheDocument();
  });

  it('blocks a description shorter than 3 characters without a request', async () => {
    const client = spyClient();
    renderApp('/describe', { client });
    await describeAndSubmit(' ab ');
    expect(client.submitSituation).not.toHaveBeenCalled();
    expect(textbox()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Describe what happened in at least 3 characters.')).toBeInTheDocument();
    expect(textbox()).toHaveFocus();
  });

  it('keeps an over-long description and says how much to shorten it', async () => {
    const client = spyClient();
    renderApp('/describe', { client });
    await describeAndSubmit('x'.repeat(1034));
    expect(screen.getByText('1,034 of 1,000 characters, 34 too many')).toBeInTheDocument();
    expect(screen.getByText('Shorten your description by 34 characters.')).toBeInTheDocument();
    expect(textbox()).toHaveValue('x'.repeat(1034));
    expect(client.submitSituation).not.toHaveBeenCalled();
  });

  it('sends the trimmed text and the consent choice', async () => {
    const client = spyClient();
    renderApp('/describe', { client });
    fireEvent.click(screen.getByRole('checkbox', { name: /Help improve Nyayam/ }));
    await describeAndSubmit('  Seller refuses a refund  ');
    expect(client.submitSituation).toHaveBeenCalledWith({ text: 'Seller refuses a refund', consentToImprove: true });
  });

  it('explains a failed check and offers the manual list, keeping the text', async () => {
    renderApp('/describe', { client: createFixtureClient({ sample: 'error' }) });
    await describeAndSubmit('Seller refuses a refund');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('We could not check your description right now.');
    expect(within(alert).getByRole('link', { name: 'Choose your situation from the list' })).toHaveAttribute(
      'href',
      '/choose',
    );
    expect(textbox()).toHaveValue('Seller refuses a refund');
    expect(alert).toHaveFocus(); // the pressed button was disabled while the request ran
  });

  it('always offers the manual list', () => {
    renderApp('/describe');
    expect(screen.getByRole('link', { name: 'Choose your situation from a list' })).toHaveAttribute('href', '/choose');
  });

  it('shows where the citizen is in the flow', () => {
    renderApp('/describe');
    const progress = screen.getByRole('region', { name: 'Progress' });
    expect(within(progress).getByText('Describe').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(progress).toHaveTextContent('Step 1 of 4');
  });
});

// ------------------------------------------------------------------ decision screens (E6-2)

describe('decision: accept', () => {
  it('asks the citizen to confirm and never proceeds on its own', async () => {
    const client = spyClient('accept');
    renderApp('/describe', { client });
    await describeAndSubmit();
    expect(h1()).toHaveTextContent('Is this your situation?');
    expect(h1()).toHaveFocus();
    expect(screen.getByText('Defective product / refund refused')).toBeInTheDocument();
    expect(screen.queryByText(/0\.85|85 ?%/)).toBeNull(); // no confidence shown
    expect(client.confirmSituation).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Yes, continue' })));
    expect(client.confirmSituation).toHaveBeenCalledWith('sit_7Q2MFIXTURE', 'LE-CONS-0001');
    expect(h1()).toHaveTextContent('Defective product / refund refused');
    expect(screen.getByRole('region', { name: 'Progress' })).toHaveTextContent('Step 3 of 4');
  });

  it('"No" shows the other options, not the rejected one', async () => {
    renderApp('/describe', { client: spyClient('accept') });
    await describeAndSubmit();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'No, show other options' })));
    const group = screen.getByRole('group', { name: 'Which is closest to your situation?' });
    const names = within(group).getAllByRole('radio').map((r) => r.labels[0].textContent);
    expect(names).toEqual(['Tenant security deposit not returned', 'Filing a police complaint', 'None of these']);
    expect(screen.getByRole('heading', { name: 'Which is closest to your situation?' })).toHaveFocus();
  });
});

describe('decision: clarify', () => {
  it('shows the options and "none of these", and needs a choice', async () => {
    const client = spyClient('clarify');
    renderApp('/describe', { client });
    await describeAndSubmit();
    expect(h1()).toHaveTextContent('Which is closest to your situation?');
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    expect(radios.every((r) => !r.checked)).toBe(true); // never auto-selected
    expect(radios.at(-1).labels[0]).toHaveTextContent('None of these');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    expect(screen.getByText('Choose an option to continue.')).toBeInTheDocument();
    expect(radios[0]).toHaveFocus();
    expect(client.confirmSituation).not.toHaveBeenCalled();
    fireEvent.click(radios[1]);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    expect(client.confirmSituation).toHaveBeenCalledWith('sit_3K8PFIXTURE', 'LE-CYB-0001');
  });

  it('"Describe it differently" returns to the input with the text kept', async () => {
    renderApp('/describe', { client: spyClient('clarify') });
    await describeAndSubmit('Seller refuses a refund');
    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Describe it differently' })));
    expect(textbox()).toHaveValue('Seller refuses a refund');
  });
});

describe('decision: out of scope', () => {
  it('says so plainly, still offers the closest options and points to legal aid', async () => {
    renderApp('/describe', { client: spyClient('out_of_scope') });
    await describeAndSubmit();
    expect(h1()).toHaveTextContent('This might not be covered yet');
    expect(screen.getAllByRole('radio').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('region', { name: 'Free legal help' })).toBeInTheDocument();
  });

  it('"None of these" leads to the not-covered page with legal aid and ways back', async () => {
    const client = spyClient('out_of_scope');
    renderApp('/describe', { client });
    await describeAndSubmit();
    fireEvent.click(screen.getByRole('radio', { name: 'None of these' }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    expect(client.confirmSituation).toHaveBeenCalledWith('sit_9D4XFIXTURE', null);
    expect(h1()).toHaveTextContent('Nyayam does not cover this yet');
    expect(screen.getByRole('region', { name: 'Free legal help' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Describe it differently' })).toHaveAttribute('href', '/describe');
    expect(screen.getByRole('link', { name: 'Choose from the five situations' })).toHaveAttribute('href', '/choose');
  });
});

describe('manual choice', () => {
  it('lists every supported situation and confirms the choice', async () => {
    const client = spyClient();
    renderApp('/choose', { client });
    expect(await screen.findByRole('heading', { level: 1, name: 'Choose your situation' })).toBeInTheDocument();
    const radios = await screen.findAllByRole('radio');
    expect(radios).toHaveLength(6); // five situations + none of these
    expect(screen.getByRole('link', { name: 'Describe it in your own words' })).toHaveAttribute('href', '/describe');
    fireEvent.click(screen.getByRole('radio', { name: /Salary not paid/ }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    expect(client.confirmSituation).toHaveBeenCalledWith(null, 'LE-WAGE-0001');
    expect(h1()).toHaveTextContent('Salary not paid');
  });

  it('after a description that could not be checked, the list choice is not tied to an earlier one', async () => {
    const client = spyClient('clarify');
    renderApp('/describe', { client });
    await describeAndSubmit('Seller refuses a refund'); // checked: situation sit_3K8PFIXTURE
    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Describe it differently' })));
    client.submitSituation.mockRejectedValueOnce(new ApiError('network', 'down'));
    await describeAndSubmit('My employer has not paid my salary for two months');
    const alert = screen.getByRole('alert');
    await act(async () =>
      fireEvent.click(within(alert).getByRole('link', { name: 'Choose your situation from the list' })),
    );
    fireEvent.click(await screen.findByRole('radio', { name: /Salary not paid/ }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue' })));
    expect(client.confirmSituation).toHaveBeenLastCalledWith(null, 'LE-WAGE-0001');
  });

  it('a failed list load explains and offers a retry', async () => {
    const client = {
      ...spyClient(),
      listLifeEvents: vi.fn().mockRejectedValueOnce(new ApiError('network', 'down')),
    };
    renderApp('/choose', { client });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('We could not load the list of situations.');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('routing guards', () => {
  it('a decision screen without a description goes back to the input', () => {
    renderApp('/understand');
    expect(h1()).toHaveTextContent('What happened?');
  });
});
