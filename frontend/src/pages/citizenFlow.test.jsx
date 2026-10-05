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

describe('first use: the welcome', () => {
  it('reassures first, then shows value, how it works, the approved disclaimer and privacy, then one action', async () => {
    renderApp('/', { disclaimerSeen: false });
    expect(h1()).toHaveTextContent(/You don’t need to know the law\.\s*Just tell us what happened\./);
    const main = screen.getByRole('main');
    const help = await within(main).findByRole('list', { name: 'What Nyayam can help with' });
    expect(within(help).getAllByRole('listitem')).toHaveLength(5);
    const how = within(main).getByRole('list', { name: 'How it works' });
    expect(within(how).getAllByRole('listitem')).toHaveLength(4);
    expect(main).toHaveTextContent(DISCLAIMER);
    expect(main).toHaveTextContent(PII_WARNING);
    expect(within(main).getByRole('button', { name: 'I understand, continue' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Progress' })).toBeNull(); // the flow has not started
  });

  it('must be acknowledged before the flow starts, and is remembered for the session', async () => {
    renderApp('/describe', { disclaimerSeen: false });
    expect(h1()).toHaveTextContent(/You don’t need to know the law/);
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
    expect(describedBy).toContain(screen.getByText(PII_WARNING).closest('[id]').id);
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
    expect(alert).toHaveTextContent('Your description could not be checked right now.');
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
    expect(within(progress).getByText('What happened').closest('li')).toHaveAttribute('aria-current', 'step');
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

  it('a failed list load explains and offers a retry', async () => {
    const client = {
      ...spyClient(),
      listLifeEvents: vi.fn().mockRejectedValueOnce(new ApiError('network', 'down')),
    };
    renderApp('/choose', { client });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The list of situations could not be loaded right now.');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('routing guards', () => {
  it('a decision screen without a description goes back to the input', () => {
    renderApp('/understand');
    expect(h1()).toHaveTextContent('What happened?');
  });
});

// ------------------------------------------------------------------ visual-approval prototype (W03-10)

describe('the journey thread (progress)', () => {
  it('marks the current stage in text: "Step n of 4" and "You are here"', () => {
    renderApp('/describe');
    const progress = screen.getByRole('region', { name: 'Progress' });
    const current = within(progress).getByText('What happened').closest('li');
    expect(current).toHaveAttribute('aria-current', 'step');
    expect(current).toHaveTextContent('You are here');
    expect(within(progress).getAllByText('You are here')).toHaveLength(1);
    expect(within(progress).getAllByRole('listitem')).toHaveLength(4);
  });

  it('names where the citizen has been and what comes next', () => {
    renderApp('/confirmed?seed=confirmed', { disclaimerSeen: false });
    const progress = screen.getByRole('region', { name: 'Progress' });
    expect(progress).toHaveTextContent('Step 3 of 4');
    expect(within(progress).getByText('A few questions').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(within(progress).getByText('What happened').closest('li')).toHaveTextContent('Done');
    expect(within(progress).getByText('Your route').closest('li')).toHaveTextContent('Next');
  });
});

describe('decision screens keep the citizen oriented', () => {
  it('show their own words, with a way back to edit them', async () => {
    renderApp('/describe', { client: spyClient('clarify') });
    await describeAndSubmit('The mixer stopped working and the seller refuses a refund');
    const recap = screen.getByRole('region', { name: 'In your words' });
    expect(recap).toHaveTextContent('The mixer stopped working and the seller refuses a refund');
    expect(within(recap).getByRole('link', { name: 'Edit your description' })).toHaveAttribute('href', '/describe');
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/describe');
  });
});

describe('after a choice: the transition state', () => {
  it('confirms the choice in text, keeps the citizen’s words, and does not claim a route exists', async () => {
    renderApp('/describe', { client: spyClient('accept') });
    await describeAndSubmit('The mixer stopped working and the seller refuses a refund');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Yes, continue' })));
    expect(h1()).toHaveTextContent('Defective product / refund refused');
    expect(screen.getByText('We understand what you’re dealing with.')).toBeInTheDocument();
    const next = screen.getByRole('list', { name: 'What happens next' });
    expect(within(next).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('region', { name: 'In your words' })).toHaveTextContent('The mixer stopped working');
    expect(screen.getByText(/Your route is built from your answers/)).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Continue to the questions' })));
    expect(h1()).toHaveTextContent('The prototype ends here');
  });
});

describe('review tools (fixtures only)', () => {
  it('a review index links every screen and state', async () => {
    renderApp('/review', { disclaimerSeen: false });
    expect(await screen.findByRole('heading', { level: 1, name: 'Prototype showroom' })).toBeInTheDocument();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(screen.getAllByRole('img').length).toBeGreaterThanOrEqual(8); // a preview of each screen
    for (const path of ['/', '/describe', '/understand?sample=accept&seed=example', '/understand?sample=clarify&seed=example',
      '/understand?sample=out_of_scope&seed=example', '/choose', '/not-covered', '/confirmed?seed=confirmed']) {
      expect(hrefs).toContain(path);
    }
  });

  it('a seeded link opens a screen directly, with sample text', () => {
    renderApp('/understand?sample=clarify&seed=example', { disclaimerSeen: false });
    expect(h1()).toHaveTextContent('Which is closest to your situation?');
    expect(screen.getByRole('region', { name: 'In your words' })).not.toBeEmptyDOMElement();
  });

  it('a seeded validation state opens with its error shown', () => {
    renderApp('/describe?seed=too-short', { disclaimerSeen: false });
    expect(screen.getByText('Describe what happened in at least 3 characters.')).toBeInTheDocument();
  });

  it('"Mark draft copy" outlines wording that is not yet approved', () => {
    renderApp('/');
    const toggle = screen.getByRole('checkbox', { name: 'Mark draft copy' });
    fireEvent.click(toggle);
    expect(document.documentElement).toHaveAttribute('data-copy-review', 'true');
    expect(document.querySelectorAll('[data-copy="draft"]').length).toBeGreaterThan(0);
    fireEvent.click(toggle);
    expect(document.documentElement).toHaveAttribute('data-copy-review', 'false');
  });
});
