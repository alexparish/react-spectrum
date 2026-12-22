/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 */

import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  CheckboxButton,
  CheckboxField,
  CheckboxGroup,
  ComboBox,
  I18nProvider,
  Input,
  Label,
  Link,
  ListBox,
  ListBoxItem,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  RadioButton,
  RadioField,
  RadioGroup,
  SearchField,
  Select,
  SelectValue,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TextField
} from 'react-aria-components';
import {CellTableFixture} from './collections';
import React from 'react';

const teams = Array.from({length: 8}, (_, i) => `Team ${i}`);
const options = teams.map(team => (
  <ListBoxItem key={team} id={team}>
    {team}
  </ListBoxItem>
));

const createItems = (size: number) =>
  Array.from({length: size}, (_, i) => ({
    id: `item-${i}`,
    index: i,
    name: `Record ${i}`,
    owner: teams[i % teams.length],
    status: i % 3 === 0 ? 'Review' : 'Active',
    amount: `$${100 + i}`,
    date: 'Oct 14, 2026',
    category: `Category ${i % 8}`
  }));

// A public listing page: navigation, search, filters, results, and a form.
// Overlays are closed.
function ListingPage({size}: {size: number}) {
  return (
    <>
      <header>
        <nav>
          {['Home', 'Records', 'Teams', 'News', 'About', 'Help'].map(name => (
            <Link key={name} href={`/${name}`}>
              {name}
            </Link>
          ))}
        </nav>
        <SearchField>
          <Label>Search</Label>
          <Input />
          <Button>Clear</Button>
        </SearchField>
        <MenuTrigger>
          <Button>Account</Button>
          <Popover>
            <Menu>
              <MenuItem>Profile</MenuItem>
              <MenuItem>Sign out</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
      </header>
      <Breadcrumbs>
        <Breadcrumb>
          <Link href="/Home">Home</Link>
        </Breadcrumb>
        <Breadcrumb>
          <Link>Records</Link>
        </Breadcrumb>
      </Breadcrumbs>
      <Tabs>
        <TabList aria-label="Results">
          <Tab id="records">Records</Tab>
          <Tab id="news">News</Tab>
        </TabList>
        <TabPanel id="records">
          <Select defaultValue="Team 0">
            <Label>Team</Label>
            <Button>
              <SelectValue />
            </Button>
            <Popover>
              <ListBox>{options}</ListBox>
            </Popover>
          </Select>
          <CheckboxGroup>
            <Label>Status</Label>
            {['Active', 'Review', 'Archived'].map(status => (
              <CheckboxField key={status} value={status}>
                <CheckboxButton>{status}</CheckboxButton>
              </CheckboxField>
            ))}
          </CheckboxGroup>
          <ul>
            {createItems(size).map(item => (
              <li key={item.id} data-record={item.id}>
                <img src={`/${item.id}.png`} alt="" width="160" height="90" loading="lazy" />
                <h3>
                  <Link href={`/Records/${item.id}`}>{item.name}</Link>
                </h3>
                <p>
                  {item.owner} · {item.category} · <time>{item.date}</time>
                </p>
                <Button aria-label={`Save ${item.name}`}>Save</Button>
              </li>
            ))}
          </ul>
        </TabPanel>
        <TabPanel id="news">No news yet.</TabPanel>
      </Tabs>
      <form>
        <TextField name="email" type="email" isRequired>
          <Label>Email</Label>
          <Input />
        </TextField>
        <ComboBox name="team">
          <Label>Follow a team</Label>
          <Input />
          <Button>Show teams</Button>
          <Popover>
            <ListBox>{options}</ListBox>
          </Popover>
        </ComboBox>
        <RadioGroup name="updates" defaultValue="weekly">
          <Label>Updates</Label>
          <RadioField value="daily">
            <RadioButton>Daily</RadioButton>
          </RadioField>
          <RadioField value="weekly">
            <RadioButton>Weekly</RadioButton>
          </RadioField>
        </RadioGroup>
        <Button type="submit">Subscribe</Button>
      </form>
    </>
  );
}

// One per action in scenarios.mjs.
const pages = {
  listing: (size: number) => <ListingPage size={size} />,
  table: (size: number) => <CellTableFixture items={createItems(size)} />
};

// Like window.__bench in measure.ts.
Object.assign(globalThis, {
  __bench: {
    page: (name: keyof typeof pages, size: number) => (
      <I18nProvider locale="en-US">{pages[name](size)}</I18nProvider>
    )
  }
});
