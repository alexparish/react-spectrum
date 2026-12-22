/** @jest-environment node */

/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import {JSDOM} from 'jsdom';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {render} from '@testing-library/react';
import TestRenderer from 'react-test-renderer';
import {useIsServerRender} from '../../src/utils/useIsServerRender';

// Imports run first, so the document is added after useIsServerRender is imported. This also happens
// in tests that set up a DOM themselves.
let {window} = new JSDOM();
let {document} = window;
Object.assign(global, {window, document});

describe('useIsServerRender', () => {
  let values = [];
  let Example = () => {
    values.push(useIsServerRender());
    return <div />;
  };

  let renderOnServer = () => {
    delete global.document;
    let html = ReactDOMServer.renderToString(<Example />);
    global.document = document;
    return html;
  };

  beforeEach(() => {
    values = [];
  });

  it('should be true when server rendering in React 18 and later', () => {
    renderOnServer();
    expect(values).toEqual([parseInt(React.version, 10) >= 18]);
  });

  it('should be false when rendering into a document that was added later', () => {
    let {rerender} = render(<Example />);
    rerender(<Example />);
    expect(new Set(values)).toEqual(new Set([false]));
  });

  it('should be false when hydrating a document that was added later', () => {
    let container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderOnServer();
    values = [];
    let {rerender} = render(<Example />, {container, hydrate: true});
    rerender(<Example />);
    expect(new Set(values)).toEqual(new Set([false]));
  });

  it('should be false in other renderers without a document', () => {
    // react-test-renderer logs that it is deprecated.
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    delete global.document;
    TestRenderer.act(() => {
      TestRenderer.create(<Example />).update(<Example />);
    });
    global.document = document;
    expect(new Set(values)).toEqual(new Set([false]));
  });
});
