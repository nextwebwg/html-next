export const acceptedChildSource = `<template component="x-column">
  <defs><prop name="field" type="string" default="default">Field.</prop><slot name="detail"></slot></defs>
  <strong>{$field}<slot name="detail"></slot></strong>
</template>
<template component="x-preset">
  <defs><prop name="label" type="string">Label.</prop></defs>
  <x-column from:field="$label"><em slot="detail">Preset detail</em></x-column>
</template>
<template component="x-list">
  <defs><slot accepts="x-column" as="columns"></slot><slot name="footer"></slot></defs>
  <section><ol><li $each="column of $columns" $key="$column">{$column.field}</li></ol><slot></slot><slot>Later</slot><footer><slot name="footer"></slot></footer></section>
</template>`;

export const directChildren = `<x-column field="direct"></x-column>
  <x-preset label="resolved"></x-preset>
  <template $if="true"><x-column field="conditional"></x-column></template>
  <div slot="footer">Footer</div>`;

export const childAuthor = (extra = "") => `<template component="x-page"><main><x-list>
  ${directChildren}
  ${extra}
</x-list></main></template>`;
