import PackageTable from './PackageTable.jsx';
import { A, C, CodeBlock, H2, H3, Note, OL, P, Table, UL } from './ui.jsx';
import pkg from '../../../package.json';

export default function GettingStarted() {
  return (
    <>
      <H2>Prerequisites</H2>
      <P>Install the following on your computer before you start:</P>
      <Table
        head={['Software', 'Version', 'Notes']}
        rows={[
          [
            <A href="https://nodejs.org">Node.js</A>,
            <>
              24 LTS (recommended)
              <br />
              <span className="text-gray-500 dark:text-gray-400">at least 22.13</span>
            </>,
            <>
              Required. Runs Vite and manages packages. The minimum follows the requirements of the packages in use
              (Vite 8, Tailwind CSS v4 and the test tools together: 22.13+ or 24+) and is recorded in <C>engines</C> in{' '}
              <C>package.json</C>. Node 20 is not supported (it stopped getting security updates in April 2026), nor is
              Node 23.
            </>,
          ],
          [
            'npm',
            'Comes with Node.js',
            <>
              Installed together with Node.js. On a new computer or a server, install packages with <C>npm ci</C> so
              the versions match <C>package-lock.json</C> exactly.
            </>,
          ],
          [<A href="https://git-scm.com">Git</A>, 'Latest', 'Recommended, to keep the history of code changes.'],
          [<A href="https://code.visualstudio.com">VS Code</A>, 'Latest', 'Recommended code editor.'],
          ['Browser', 'Latest Chrome / Edge / Firefox', 'To view the result during development.'],
        ]}
      />
      <P>Check the installed versions from a terminal:</P>
      <CodeBlock>{`node -v   # at least v22.13, v24 recommended
npm -v
git --version`}</CodeBlock>
      <Note type="info" title="The minimum version is kept in check by a test">
        <C>npm test</C> checks that <C>engines</C> in <C>package.json</C> is accepted by every package in{' '}
        <C>node_modules</C> and that this page names the same versions. When a package update raises the Node
        requirement, the test fails until <C>engines</C> and these Prerequisites are updated.
      </Note>

      <H3>Browsers for app users</H3>
      <P>
        Apps built with ESSENTIAL UI need the following browsers. The limits follow Tailwind CSS v4 and Vite 8's
        default build target:
      </P>
      <Table
        head={['Browser', 'Minimum version']}
        rows={[
          ['Chrome / Edge', '111'],
          ['Firefox', '128'],
          ['Safari (macOS / iPhone)', '16.4'],
        ]}
      />
      <Note type="warning" title="Older office computers">
        Windows 7 and 8.1 cannot run these browser versions (Chrome stopped at 109, Firefox at 115 ESR), so apps will
        not display correctly there. Internet Explorer is not supported.
      </Note>

      <H2>npm packages used</H2>
      <P>
        This list is read straight from the <C>package.json</C> of the React package (<C>packages/react</C>) and of the
        project root, so it always matches what is installed. Only the <b>Apps</b> packages are installed in apps that
        use ESSENTIAL UI; the <b>Development</b> packages are only for working on this library and its documentation
        site.
      </P>
      <PackageTable lang="en" />
      <P>
        These packages bring a few dependencies of their own. To see all of them, run <C>npm ls --all</C>. The exact
        versions are locked in <C>package-lock.json</C>.
      </P>

      <H3>Recommended VS Code extensions</H3>
      <UL>
        <li>
          <b>Tailwind CSS IntelliSense</b>: autocompletion and color previews for Tailwind classes.
        </li>
        <li>
          <b>Oxc</b>: shows lint findings right in the editor. <b>Prettier</b>: formats the code.
        </li>
      </UL>

      <H2>Running the project</H2>
      <OL>
        <li>Open the project folder in a terminal.</li>
        <li>
          Install all packages (once, or whenever <C>package.json</C> changes):
        </li>
      </OL>
      <CodeBlock>npm install</CodeBlock>
      <OL>
        <li value={3}>Start this documentation. The browser opens automatically:</li>
      </OL>
      <CodeBlock>npm run dev</CodeBlock>
      <P>Other available commands:</P>
      <Table
        head={['Command', 'What it does']}
        rows={[
          [<C>npm run dev</C>, 'Runs the documentation with automatic reload when code changes.'],
          [<C>npm run build</C>, <>Builds a static version into the <C>dist/</C> folder for deploying to a server.</>],
          [<C>npm run preview</C>, <>Previews the <C>build</C> output before deploying.</>],
          [<C>npm run build:lib</C>, <>Builds the library version into the <C>lib/</C> folder for use in other apps.</>],
          [<C>npm run pack:lib</C>, <>Runs <C>build:lib</C>, then packs it into an <C>klaveriuzent-essential-ui-x.y.z.tgz</C> file.</>],
          [<C>npm test</C>, <>Runs the tests in the <C>tests/</C> folder (Node's built-in test runner, no extra packages).</>],
          [<C>npm run lint</C>, "Checks the code with Oxlint (a Rust-based linter), including React's hook rules. The rules live in .oxlintrc.json."],
          [<C>npm run check</C>, <>Lint, test, then build in one go. Run it before committing or <C>pack:lib</C>.</>],
          [<C>npm run mcp</C>, <>Runs the MCP server for AI assistants (see <A href="#/ai-mcp">Using with AI</A>).</>],
        ]}
      />

      <H2>Folder structure</H2>
      <CodeBlock>{`src/
├─ components/        ← one folder per component
│  ├─ AdminLayout/     ← page shell + useAdminLayout
│  ├─ AppHeader/
│  ├─ AppSidebar/
│  ├─ AppFooter/
│  ├─ Alert/
│  ├─ Avatar/
│  ├─ Badge/
│  ├─ Button/
│  ├─ Card/
│  ├─ ApprovalFlow/  Breadcrumb/  Chart/  Checkbox/  Collapse/  CurrencyInput/  DatePicker/  Descriptions/  Drawer/  Dropdown/  Empty/  FlowDiagram/  Form/  Grid/  Input/  InputNumber/  KanbanBoard/  LineItems/  LoadingBar/  Message/  Modal/  Notification/  Pagination/  Popconfirm/  Popover/  Progress/  Radio/  ReasonModal/  Result/  Select/  Signature/  Skeleton/  Space/  Spin/  Steps/  Switch/  Tabs/  Tag/  Timeline/  Tooltip/  Upload/
│  ├─ Table/           ← data table (sorting, filters + filter row)
│  ├─ Statistic/
│  └─ index.js         ← all exports
├─ docs/               ← this documentation site
│  ├─ demos/<component>/ ← examples (1 file = 1 example)
│  ├─ guides/          ← guide pages (Indonesian & English versions)
│  ├─ i18n.jsx         ← docs language setting (ID / EN)
│  └─ pages.js         ← page list + API tables
├─ lib/icons.jsx       ← built-in icons (CheckIcon, ..., createIcon)
├─ index.css           ← docs site CSS (Tailwind + the core theme)
├─ style.css           ← prebuilt library CSS (lib/style.css)
└─ library.js          ← library build entry
mcp/                   ← MCP server for AI assistants (see Using with AI)
packages/core/src/     ← framework-free core package: theme.css, tw / cx, icon shapes,
                         locales, business logic (@klaveriuzent/essential-ui-core)
scripts/               ← shared tools: TypeScript build, accessibility check, package smoke test, etc.
tests/                 ← core/, react/, wc/, vue/, docs/, tooling/ (tests per part) and types/;
                         run with npm test`}</CodeBlock>

      <H2>Basic usage</H2>
      <P>
        Import components through the <C>@/</C> alias (it points to the <C>src/</C> folder):
      </P>
      <CodeBlock>{`import { Card, ClipboardListIcon, Statistic } from '@/components';

export default function Dashboard() {
  return (
    <>
      <Card><Statistic title="Purchase Request" value={150} prefix={<ClipboardListIcon />} /></Card>
      <Card title="Summary">Card content</Card>
    </>
  );
}`}</CodeBlock>

      <H3>Changing the theme colors</H3>
      <P>
        All colors live in <C>packages/core/src/theme.css</C> in the <C>@theme</C> block. For example, change{' '}
        <C>--color-primary</C> to change the main color in every component.
      </P>
      <P>
        Dark mode turns on with the <C>dark</C> class on <C>{'<html>'}</C>. Theme colors as text are too dark on a dark
        background, so text gets a lighter twin: write <C>text-primary dark:text-primary-light</C> (also{' '}
        <C>success</C>, <C>danger</C>, <C>info</C>, <C>secondary</C>). For colors set in a <C>style</C>, use{' '}
        <C>var(--fg-success)</C> and the like, which switch by themselves. Backgrounds such as <C>bg-primary</C> keep the
        base color, so white text on them stays readable.
      </P>
      <P>
        To switch the mode with an animation (the new look spreads in a circle from the button that was clicked), use{' '}
        <C>setDarkMode</C>. The light / dark button of <C>AppHeader</C> already does (turn it off with{' '}
        <C>themeTransition={'{false}'}</C>). For a theme change of your own, wrap it in <C>transitionTheme</C>; in React wrap
        the state update in <C>flushSync</C> so the page has changed when the new picture is taken. Browsers without View
        Transitions, and the system "reduce motion" setting, switch at once.
      </P>
      <CodeBlock>{`import { setDarkMode, transitionTheme } from '@/components';

// just the dark class on <html>
<button onClick={(e) => setDarkMode(!dark, { from: e.currentTarget })}>Dark mode</button>

// or your own state (e.g. passed on to AdminLayout theme)
transitionTheme(() => flushSync(() => setTheme(next)), { from: e.currentTarget });`}</CodeBlock>

      <H3>Changing the look with className</H3>
      <P>
        Tailwind classes in <C>className</C> replace a component's default for the same property, for example{' '}
        <C>{'<Form.Item className="mb-0">'}</C>, <C>{'<Card className="rounded-lg">'}</C>, or{' '}
        <C>{'<Input className="h-10">'}</C>. When building a new component, use the <C>unless()</C> helper from{' '}
        <C>@klaveriuzent/essential-ui-core</C> (<C>packages/core/src/cx.ts</C>) for defaults that may be replaced: Tailwind does not make a later class win
        automatically.
      </P>

      <H2>Using it in another app</H2>
      <P>
        The ESSENTIAL UI React package can be installed into other React apps (purchasing, approval, monitoring, and so on) as a
        package. React, React DOM and the font are not bundled, so the app keeps a single copy of React. The icons the components need are built in; apps may still add any icon package for their own icons.
      </P>
      <Note title="Not a React app?">
        Besides the React package there is a Web Components package (<C>@klaveriuzent/essential-ui-wc</C>) for plain
        HTML, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte, Laravel and Django, a Blazor package (
        <C>Klaveriuzent.EssentialUI.Blazor</C>), and a Vue package (<C>@klaveriuzent/essential-ui-vue</C>). Install steps and examples are on{' '}
        <A href="#/frameworks">Frameworks &amp; Packages</A>. The React package can also be installed from GitHub
        Packages; that page shows how.
      </Note>
      <OL>
        <li>In the ESSENTIAL UI folder, build the package file:</li>
      </OL>
      <CodeBlock>{`npm run pack:lib   # creates klaveriuzent-essential-ui-${pkg.version}.tgz`}</CodeBlock>
      <OL>
        <li value={2}>
          In the app folder, install that file. The <C>.tgz</C> is copied and its version is recorded in{' '}
          <C>package.json</C>, so it does not depend on the public npm registry:
        </li>
      </OL>
      <CodeBlock>{`npm install ../ESSENTIAL_UI/klaveriuzent-essential-ui-${pkg.version}.tgz`}</CodeBlock>
      <OL>
        <li value={3}>Load the CSS in the way that fits the app:</li>
      </OL>
      <Table
        head={['App', 'How to load the CSS']}
        rows={[
          [
            'Without Tailwind',
            <>
              In <C>main.jsx</C>: <C>import '@klaveriuzent/essential-ui/style.css';</C> (prebuilt CSS with Tailwind's reset +
              the classes the components use).
            </>,
          ],
          [
            'With Tailwind v4',
            <>
              In the main CSS, after <C>@import "tailwindcss";</C> add{' '}
              <C>@import "@klaveriuzent/essential-ui/tailwind.css";</C>. The color tokens are loaded and the app's Tailwind also
              generates the classes used inside the components.
            </>,
          ],
        ]}
      />
      <P>Then import components straight from the package name:</P>
      <CodeBlock>{`import { Button, Card, Table } from '@klaveriuzent/essential-ui';`}</CodeBlock>
      <Note type="info" title="Updating the version">
        Raise <C>version</C> in <C>packages/react/package.json</C>, run <C>npm run pack:lib</C> again, then install the
        new <C>.tgz</C> file in the app. Avoid <C>npm install ../ESSENTIAL_UI</C> (a symlink): the app can end up
        loading two copies of React, and components with hooks will throw errors.
      </Note>

      <H2>Adding to the documentation</H2>
      <UL>
        <li>
          <b>New example:</b> create a file in <C>src/docs/demos/&lt;component&gt;/</C>, for example{' '}
          <C>03-new-example.jsx</C>, starting with a <C>title</C>, <C>title.en</C>, <C>description</C>, and{' '}
          <C>description.en</C> comment. It shows up on the component's page automatically.
        </li>
        <li>
          <b>Example helper files:</b> shared data or code goes in a file starting with an underscore, e.g.{' '}
          <C>_data.js</C>. It is not an example itself, but its source shows as a tab under <b>Show code</b> in every
          example that imports it (<C>./_data.js</C> or <C>../table/_data.js</C>), so copied code stays complete.
        </li>
        <li>
          <b>Variant choices in an example:</b> do not put buttons that switch variants inside the example. Add a{' '}
          <C>control: status = success | info | error</C> line (buttons; <C>*</C> marks the starting choice, e.g.{' '}
          <C>404*</C>) or <C>control: loading = boolean on</C> (a switch) to that comment. The control shows in the
          action band next to Reload, and its value reaches the demo as a prop:{' '}
          <C>{"function Demo({ status = 'success' })"}</C>.
        </li>
        <li>
          <b>New component:</b> create the component in <C>packages/react/src/components/</C>, add one entry to{' '}
          <C>src/docs/pages.js</C> (title, group, API table), then create its demo folder. Translatable text
          is written as <C>{"{ id: '...', en: '...' }"}</C>.
        </li>
        <li>
          <b>Logic worth testing:</b> put it in the core package, a <C>.ts</C> file without JSX (e.g.{' '}
          <C>packages/core/src/Form/rules.ts</C>, <C>packages/core/src/Table/tableUtils.ts</C>), then add{' '}
          <C>tests/core/&lt;name&gt;.test.js</C>. Node's test runner reads <C>.ts</C>, but not <C>.tsx</C>.
        </li>
      </UL>

      <Note type="warning" title="EBUSY error on npm install / uninstall on Windows?">
        Usually another program still has a folder inside <C>node_modules</C> open, for example a terminal sitting
        in that folder or an <C>npm run dev</C> server that is still running. Close that program, then run the
        command again.
      </Note>
    </>
  );
}
