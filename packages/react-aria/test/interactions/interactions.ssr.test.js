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

import {fireEvent, screen} from '@testing-library/react';
import {testSSR} from '@react-spectrum/test-utils-internal';

describe('interactions SSR', function () {
  it('should render the same press props on the server and handle presses after hydration', async function () {
    await testSSR(
      __filename,
      `
      import {useHover, usePress} from '../../exports/index.ts';
      import {PressResponder} from '../../src/interactions/PressResponder.tsx';

      function Example(props) {
        let ref = React.useRef();
        let {hoverProps, isHovered} = useHover({});
        let {pressProps, isPressed} = usePress({...props, ref});
        return <button {...hoverProps} {...pressProps} ref={ref} data-pressed={isPressed} data-hovered={isHovered}>{props.children}</button>;
      }

      function App() {
        let [count, setCount] = React.useState(0);
        return (
          <PressResponder id="context-id" onPress={() => setCount(c => c + 1)}>
            <Example title="custom" isPressed preventFocusOnPress shouldCancelOnPointerExit allowTextSelectionOnPress>
              {\`presses: \${count}\`}
            </Example>
          </PressResponder>
        );
      }

      <App />
    `,
      () => {
        expect(document.querySelector('#root').innerHTML).toBe(
          '<button id="context-id" title="custom" data-react-aria-pressable="true" data-pressed="true" data-hovered="false">presses: 0</button>'
        );
      }
    );

    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('presses: 1');
  });

  it('should return the same handlers on the server and when hydrating', async function () {
    // Components may render differently depending on which handlers they are given. testSSR fails if
    // hydrating logs a mismatch, and the text shows which hook it came from.
    await testSSR(
      __filename,
      `
      import {useFocus, useFocusWithin, usePress} from '../../exports/index.ts';

      // Mouse, touch and pointer handlers also depend on what the environment supports.
      function Handlers({name, props}) {
        let handlers = ['onClick', 'onKeyDown', 'onFocus', 'onBlur'].filter(key => props[key]);
        return <div>{name}: {handlers.join(' ')}</div>;
      }

      function Example() {
        return (
          <>
            <Handlers name="usePress" props={usePress({}).pressProps} />
            <Handlers name="usePress disabled" props={usePress({isDisabled: true}).pressProps} />
            <Handlers name="useFocus onFocus" props={useFocus({onFocus() {}}).focusProps} />
            <Handlers name="useFocus onBlur" props={useFocus({onBlur() {}}).focusProps} />
            <Handlers name="useFocus onFocusChange" props={useFocus({onFocusChange() {}}).focusProps} />
            <Handlers name="useFocus disabled" props={useFocus({onBlur() {}, isDisabled: true}).focusProps} />
            <Handlers name="useFocusWithin" props={useFocusWithin({}).focusWithinProps} />
            <Handlers name="useFocusWithin disabled" props={useFocusWithin({isDisabled: true}).focusWithinProps} />
          </>
        );
      }

      <Example />
    `
    );
  });
});
