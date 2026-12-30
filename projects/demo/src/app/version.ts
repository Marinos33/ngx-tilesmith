// The library's own `package.json`, not the workspace's: the version a consumer would install.
// Read from the manifest so a release bumps the label with it.
import { version } from '../../../ngx-tilesmith/package.json';

export const TILESMITH_VERSION = version;

/** What the sidebars put in their footer. */
export const TILESMITH_VERSION_LABEL = `v${version}`;
