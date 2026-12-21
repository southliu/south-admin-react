import type { Key } from 'react';
import { getRolePermission, type PermissionData } from '@/servers/system/role';
import { useApiOptions } from '@/components/Selects/hooks/useApiOptions';
import { Spin, type SelectProps } from 'antd';
import { useMemo } from 'react';
import MenuAuthorize from './MenuAuthorize';

interface Props extends SelectProps {
  id: string;
}

function AuthorizeSelect(props: Props) {
  const { id, value, onChange } = props;
  const params = useMemo(() => ({ roleId: id }), [id]);
  const { options, isLoading } = useApiOptions(
    { api: getRolePermission, params, key: 'treeData' },
    true,
  );

  /**
   * 点击复选框
   * @param checkedKeys - 已选中的权限标识，用于同步授权数据
   */
  const handleCheckedKeysChange = (checkedKeys: Key[]) => {
    // 将字符串数组转换为整数数组
    const numberKeys = checkedKeys.map((key) =>
      typeof key === 'string' ? parseInt(key, 10) : (key as number),
    );
    onChange?.(numberKeys);
  };

  return (
    <Spin spinning={isLoading}>
      <MenuAuthorize
        isBordered
        treeData={options as PermissionData[]}
        defaultCheckedKeys={value || []}
        onChange={handleCheckedKeysChange}
      />
    </Spin>
  );
}

export default AuthorizeSelect;
