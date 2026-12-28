// English texts of Result: enUS.Result (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  // screen reader status read before the title, so the status does not rely on the icon color
  success: 'Success',
  error: 'Failed',
  info: 'Information',
  warning: 'Warning',
  code: (code: string) => `Error ${code}`,
  // default title and explanation of the 403 / 404 / 500 pages when none is given
  title403: 'You do not have access to this page',
  subTitle403: 'Ask your administrator for access if you need this page.',
  title404: 'Page not found',
  subTitle404: 'The address may be mistyped, or the page was moved or removed.',
  title500: 'Something went wrong on our side',
  subTitle500: 'This is not your fault. Please try again in a moment.',
} satisfies NonNullable<LocalePack['Result']>;
