function selectedIds(selector) {
  return Array.from(document.querySelectorAll(selector), trigger => {
    const key = Object.keys(trigger).find(k => k.startsWith('__reactFiber$'));
    const path = [];
    let root = trigger[key];
    while (root?.return) { path.push(root); root = root.return; }
    let node = root?.stateNode?.current;
    let id;
    for (let i = path.length - 1; node && i >= 0; i--) {
      let child = node.child;
      while (child && child !== path[i] && child !== path[i].alternate) child = child.sibling;
      node = child;
      const value = node?.memoizedProps?.value;
      if (value?.effortIndex instanceof Map) id = value.selectedModel?.modelId;
    }
    return node && typeof id === 'string' ? id : '';
  });
}
