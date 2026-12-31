// Retain the last local copy of a formerly shared group without using its remote connection.
export function localizeGroups(data){
  if(!Array.isArray(data.groups)||!data.groups.some(g=>g?.cloud)) return data;
  return {...data,groups:data.groups.map(group=>{
    if(!group?.cloud)return group;
    const {cloud,...local}=group;
    return {...local,formerlyShared:true};
  })};
}
