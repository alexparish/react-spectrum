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

import {act, render} from '@react-spectrum/test-utils-internal';
import {Button} from '../src/Button';
import {Cell, Column, Row, Table, TableBody, TableHeader} from '../src/Table';
import {CheckboxButton, CheckboxField} from '../src/Checkbox';
import {Input} from '../src/Input';
import {Link} from '../src/Link';
import {RadioButton, RadioField, RadioGroup} from '../src/RadioGroup';
import React from 'react';
import {SwitchButton, SwitchField} from '../src/Switch';
import {TextArea} from '../src/TextArea';
import {ToggleButton} from '../src/ToggleButton';

let table = (column, row, cell) => (
  <Table aria-label="Test">
    <TableHeader>
      <Column isRowHeader {...column}>
        Foo
      </Column>
    </TableHeader>
    <TableBody>
      <Row {...row}>
        <Cell {...cell}>Bar</Cell>
      </Row>
    </TableBody>
  </Table>
);

describe('useDOMElement', () => {
  it.each([
    ['Button', 'button', props => <Button {...props} />],
    ['ToggleButton', 'button', props => <ToggleButton {...props} />],
    ['Link', 'a', props => <Link href="#foo" {...props} />],
    ['Input', 'input', props => <Input {...props} />],
    ['TextArea', 'textarea', props => <TextArea {...props} />],
    [
      'CheckboxButton',
      'label',
      props => (
        <CheckboxField>
          <CheckboxButton {...props} />
        </CheckboxField>
      )
    ],
    [
      'RadioButton',
      'label',
      props => (
        <RadioGroup aria-label="Test">
          <RadioField value="a">
            <RadioButton {...props} />
          </RadioField>
        </RadioGroup>
      )
    ],
    [
      'SwitchButton',
      'label',
      props => (
        <SwitchField>
          <SwitchButton {...props} />
        </SwitchField>
      )
    ],
    ['Column', 'th', props => table(props)],
    ['Row', 'tr', props => table({}, props)],
    ['Cell', 'td', props => table({}, {}, props)]
  ])(
    '%s should keep the same element when a custom render function is added or removed',
    (name, ElementType, renderComponent) => {
      let element = null;
      let ref = jest.fn(node => {
        element = node;
      });
      let refTypes = new Set();
      let renderElement = props => {
        refTypes.add(typeof props.ref);
        return <ElementType {...props} data-custom="true" />;
      };
      let {rerender} = render(renderComponent({ref}));
      expect(element.localName).toBe(ElementType);
      ref.mockClear();

      rerender(renderComponent({ref, render: renderElement}));
      expect(element).toHaveAttribute('data-custom', 'true');
      expect([...refTypes]).toEqual(['function']);

      rerender(renderComponent({ref}));
      expect(element).not.toHaveAttribute('data-custom');

      // The ref would be called again if the element were replaced.
      expect(ref).not.toHaveBeenCalled();
    }
  );

  it('should keep the same element when an initial custom render function is removed', () => {
    let {getByRole, rerender} = render(
      <Button render={props => <button {...props} data-custom="true" />} />
    );
    let button = getByRole('button');
    rerender(<Button />);
    expect(getByRole('button')).toBe(button);
    expect(button).not.toHaveAttribute('data-custom');
  });

  it('should support hooks in a custom render function that is added when the element type changes', () => {
    let useCustomLink = props => {
      let [state] = React.useState('foo');
      return (
        <a {...props} data-state={state}>
          Test
        </a>
      );
    };
    let {getByRole, rerender} = render(<Link />);
    rerender(<Link href="#foo" render={useCustomLink} />);
    expect(getByRole('link')).toHaveAttribute('data-state', 'foo');

    rerender(<Link />);
    expect(getByRole('link')).not.toHaveAttribute('data-state');
  });

  it('should warn when an added custom render function returns the wrong element type', () => {
    using warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    let {rerender} = render(<Button />);
    rerender(<Button render={props => <div {...props} />} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Expected <button>, got <div>'));
  });

  it('should run hooks in a custom render function in their own component', () => {
    // Called whenever the Button itself renders.
    let className = jest.fn(() => 'test');
    let setState;
    let useCustomButton = props => {
      let [state, _setState] = React.useState('foo');
      setState = _setState;
      return <button {...props} data-state={state} />;
    };
    let {getByRole} = render(<Button className={className} render={useCustomButton} />);
    className.mockClear();

    act(() => setState('bar'));
    expect(getByRole('button')).toHaveAttribute('data-state', 'bar');
    expect(className).not.toHaveBeenCalled();
  });
});
